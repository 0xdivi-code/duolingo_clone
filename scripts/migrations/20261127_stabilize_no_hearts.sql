-- Stabilisation pass: remove hearts/gems, fix progression, lock down privileges.
--
-- No user rows exist yet, so column drops destroy nothing. Content, levels and
-- user_progress are untouched.

-- ---------------------------------------------------------------------------
-- 1. Remove the hearts and gems economy
-- ---------------------------------------------------------------------------
drop function if exists public.current_hearts(uuid);
drop function if exists public.refill_hearts();

-- ---------------------------------------------------------------------------
-- 2. Progression: correct unlock rule
--    Previously the function returned early for position <= 1, which meant the
--    first lesson of EVERY unit was startable without finishing the unit before
--    it. The rule below matches the client: unit 1 lesson 1 is always open, a
--    lesson opens when its predecessor is complete, and the first lesson of a
--    later unit opens when the previous unit is finished.
-- ---------------------------------------------------------------------------
create or replace function public.assert_level_unlocked(p_user uuid, p_level uuid)
returns void
language plpgsql
stable
security definer
set search_path to ''
as $$
  declare
    v_unit uuid; v_upos int; v_pos int; v_prev uuid; v_done boolean;
  begin
    select l.unit_id, u.position, l.position
      into v_unit, v_upos, v_pos
      from public.levels l
      join public.units u on u.id = l.unit_id
      where l.id = p_level;

    if v_unit is null then raise exception 'unknown level'; end if;
    if v_upos = 1 and v_pos = 1 then return; end if;

    select l.id into v_prev
      from public.levels l
      where l.unit_id = v_unit and l.position = v_pos - 1;

    if v_prev is null then
      select l.id into v_prev
        from public.levels l
        join public.units u on u.id = l.unit_id
        where u.course_id = (select course_id from public.units where id = v_unit)
          and u.position = v_upos - 1
        order by l.position desc
        limit 1;
    end if;

    if v_prev is null then return; end if;

    select exists (
      select 1 from public.user_progress up
      where up.user_id = p_user and up.level_id = v_prev
    ) into v_done;

    if not v_done then
      raise exception 'level_locked' using errcode = '42501';
    end if;
  end;
$$;

-- ---------------------------------------------------------------------------
-- 3. start_lesson: no heart gate, no lock-out
-- ---------------------------------------------------------------------------
create or replace function public.start_lesson(p_level uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
  declare
    v_user uuid := auth.uid();
    v_session uuid;
    v_total int;
  begin
    if v_user is null then raise exception 'unauthenticated' using errcode = '42501'; end if;
    if not exists (select 1 from public.levels where id = p_level) then
      raise exception 'unknown level';
    end if;
    perform public.assert_level_unlocked(v_user, p_level);
    insert into public.lesson_sessions (user_id, level_id) values (v_user, p_level)
      returning id into v_session;
    select count(*) into v_total from public.exercises where level_id = p_level;
    return jsonb_build_object('session_id', v_session, 'exercise_count', v_total);
  end;
$$;

-- ---------------------------------------------------------------------------
-- 4. submit_answer: grade only, never penalise, never lock out
--    Mistake counting is now per distinct exercise, so retrying a question can
--    never inflate the mistake total, and a retry after a correct answer is
--    free. There is no heart arithmetic left anywhere.
-- ---------------------------------------------------------------------------
create or replace function public.submit_answer(
  p_session uuid,
  p_exercise uuid,
  p_answer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
  declare
    v_user uuid := auth.uid();
    v_level uuid;
    v_type text;
    v_payload jsonb;
    v_correct boolean := false;
    v_expected text;
    v_had_correct boolean;
    v_had_wrong boolean;
  begin
    if v_user is null then raise exception 'unauthenticated' using errcode = '42501'; end if;

    select s.level_id into v_level
      from public.lesson_sessions s
      where s.id = p_session and s.user_id = v_user and s.status = 'active';
    if v_level is null then raise exception 'session_invalid' using errcode = '42501'; end if;

    select e.type, e.payload into v_type, v_payload
      from public.exercises e
      where e.id = p_exercise and e.level_id = v_level;
    if v_type is null then raise exception 'exercise_not_in_session'; end if;

    if v_type in ('translate_tiles', 'listen_type') then
      v_correct := coalesce((p_answer -> 'tokens') = (v_payload -> 'answer'), false);
      v_expected := coalesce(v_payload ->> 'answerText', v_payload ->> 'source');
    elsif v_type in ('multiple_choice', 'select_image', 'fill_blank') then
      v_correct := (p_answer ->> 'optionId') = (v_payload ->> 'correctId');
      v_expected := v_payload ->> 'correctText';
    elsif v_type = 'match_pairs' then
      v_correct := jsonb_array_length(coalesce(p_answer -> 'pairs', '[]'::jsonb))
                   = jsonb_array_length(v_payload -> 'pairs')
        and not exists (
          select 1 from jsonb_array_elements(coalesce(p_answer -> 'pairs', '[]'::jsonb)) a
          where not exists (
            select 1 from jsonb_array_elements(v_payload -> 'pairs') p
            where p ->> 'id' = a ->> 'id'
          )
        );
      v_expected := null;
    end if;

    select
      exists (select 1 from public.exercise_attempts a
               where a.session_id = p_session and a.exercise_id = p_exercise and a.is_correct),
      exists (select 1 from public.exercise_attempts a
               where a.session_id = p_session and a.exercise_id = p_exercise and not a.is_correct)
      into v_had_correct, v_had_wrong;

    insert into public.exercise_attempts (session_id, exercise_id, answer, is_correct)
      values (p_session, p_exercise, p_answer, v_correct);

    update public.lesson_sessions s set
      correct = s.correct + case when v_correct and not v_had_correct then 1 else 0 end,
      mistakes = s.mistakes + case when (not v_correct) and (not v_had_wrong) and (not v_had_correct) then 1 else 0 end
      where s.id = p_session;

    return jsonb_build_object('correct', v_correct, 'expected', v_expected);
  end;
$$;

-- ---------------------------------------------------------------------------
-- 5. finish_lesson: XP only, idempotent, no gems, no crown inflation
-- ---------------------------------------------------------------------------
create or replace function public.finish_lesson(p_session uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
  declare
    v_user uuid := auth.uid();
    v_level uuid;
    v_status text;
    v_correct int;
    v_mistakes int;
    v_base int;
    v_bonus int;
    v_xp int;
    v_total_ex int;
    v_score int;
    v_today date := (now() at time zone 'utc')::date;
    v_streak int;
    v_last date;
  begin
    if v_user is null then raise exception 'unauthenticated' using errcode = '42501'; end if;

    -- FOR UPDATE serialises two concurrent finish calls for the same session.
    select s.level_id, s.status, s.correct, s.mistakes
      into v_level, v_status, v_correct, v_mistakes
      from public.lesson_sessions s
      where s.id = p_session and s.user_id = v_user
      for update;

    if v_level is null then raise exception 'session_invalid' using errcode = '42501'; end if;
    if v_status <> 'active' then
      raise exception 'session_already_finished' using errcode = '42501';
    end if;

    select coalesce(xp_reward, 10) into v_base from public.levels where id = v_level;
    select count(*) into v_total_ex from public.exercises where level_id = v_level;
    v_score := case
      when v_total_ex = 0 then 100
      else greatest(0, round(100.0 * least(v_correct, v_total_ex) / v_total_ex)::int)
    end;
    v_bonus := case when v_mistakes = 0 then 5 else 0 end;
    v_xp := v_base + v_bonus;

    update public.lesson_sessions
      set status = 'completed', finished_at = now(), xp_earned = v_xp
      where id = p_session;

    insert into public.user_progress (user_id, level_id, crowns, best_score, completed_at)
      values (v_user, v_level, 1, v_score, now())
      on conflict (user_id, level_id) do update
        set best_score = greatest(public.user_progress.best_score, excluded.best_score),
            completed_at = now();

    select current_streak, last_active_on into v_streak, v_last
      from public.user_stats where user_id = v_user;

    if v_last is null then
      v_streak := 1;
    elsif v_last = v_today then
      v_streak := greatest(v_streak, 1);
    elsif v_last = v_today - 1 then
      v_streak := v_streak + 1;
    else
      v_streak := 1;
    end if;

    update public.user_stats set
      total_xp = total_xp + v_xp,
      current_streak = v_streak,
      longest_streak = greatest(longest_streak, v_streak),
      last_active_on = v_today
      where user_id = v_user;

    insert into public.daily_activity (user_id, activity_date, xp)
      values (v_user, v_today, v_xp)
      on conflict (user_id, activity_date) do update
        set xp = public.daily_activity.xp + excluded.xp;

    return jsonb_build_object(
      'xp_earned', v_xp,
      'base_xp', v_base,
      'bonus_xp', v_bonus,
      'correct', v_correct,
      'mistakes', v_mistakes,
      'score', v_score,
      'streak', v_streak,
      'total_xp', (select total_xp from public.user_stats where user_id = v_user)
    );
  end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Drop the now-unused economy columns
-- ---------------------------------------------------------------------------
alter table public.user_stats drop column if exists hearts;
alter table public.user_stats drop column if exists hearts_updated_at;
alter table public.user_stats drop column if exists gems;
alter table public.lesson_sessions drop column if exists hearts_lost;

alter table public.user_stats drop constraint if exists user_stats_hearts_check;

-- ---------------------------------------------------------------------------
-- 7. Least privilege
--    Supabase's default grants give anon/authenticated INSERT, UPDATE, DELETE
--    and TRUNCATE on every table. RLS stopped the attack in practice, because
--    no permissive write policy exists, but the grants themselves were far
--    wider than the app needs. Restrict them to exactly what the client does.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

grant select on public.courses, public.units, public.levels, public.exercises
  to anon, authenticated;
grant select on public.profiles, public.user_stats, public.user_progress,
                public.daily_activity, public.lesson_sessions, public.exercise_attempts
  to authenticated;
grant insert, update on public.profiles to authenticated;

grant execute on function public.start_lesson(uuid) to authenticated;
grant execute on function public.submit_answer(uuid, uuid, jsonb) to authenticated;
grant execute on function public.finish_lesson(uuid) to authenticated;
grant execute on function public.assert_level_unlocked(uuid, uuid) to authenticated;
