-- Follow-up to stabilize_remove_hearts_gems_and_fix_progression.
--
-- Closes two XP exploits found by scripts/tests/backend-progression.sql and
-- stops shipping answer keys to the browser.

-- ---------------------------------------------------------------------------
-- 1. finish_lesson: require the lesson to be actually completed, and award
--    practice XP (not full XP) when replaying an already-completed level.
--    Before this, start_lesson + finish_lesson awarded 10-15 XP for zero work.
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
    v_attempted int;
    v_already boolean;
    v_practice boolean;
    v_score int;
    v_today date := (now() at time zone 'utc')::date;
    v_streak int;
    v_last date;
  begin
    if v_user is null then raise exception 'unauthenticated' using errcode = '42501'; end if;

    select s.level_id, s.status, s.correct, s.mistakes
      into v_level, v_status, v_correct, v_mistakes
      from public.lesson_sessions s
      where s.id = p_session and s.user_id = v_user
      for update;

    if v_level is null then raise exception 'session_invalid' using errcode = '42501'; end if;
    if v_status <> 'active' then
      raise exception 'session_already_finished' using errcode = '42501';
    end if;

    select count(*) into v_total_ex from public.exercises where level_id = v_level;
    select count(distinct a.exercise_id) into v_attempted
      from public.exercise_attempts a where a.session_id = p_session;

    -- A lesson is only complete when every exercise has been attempted at
    -- least once. Retries are unlimited and this never requires correctness,
    -- it only prevents claiming XP for a lesson that was never played.
    if v_total_ex > 0 and v_attempted < v_total_ex then
      raise exception 'lesson_incomplete' using errcode = '42501';
    end if;

    select exists (
      select 1 from public.user_progress up
      where up.user_id = v_user and up.level_id = v_level
    ) into v_already;

    select coalesce(xp_reward, 10) into v_base from public.levels where id = v_level;
    v_score := case
      when v_total_ex = 0 then 100
      else greatest(0, round(100.0 * least(v_correct, v_total_ex) / v_total_ex)::int)
    end;
    v_bonus := case when v_mistakes = 0 then 5 else 0 end;
    v_practice := v_already;
    v_xp := case when v_practice then 5 else v_base + v_bonus end;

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
      'base_xp', case when v_practice then 5 else v_base end,
      'bonus_xp', case when v_practice then 0 else v_bonus end,
      'practice', v_practice,
      'correct', v_correct,
      'mistakes', v_mistakes,
      'score', v_score,
      'streak', v_streak,
      'total_xp', (select total_xp from public.user_stats where user_id = v_user)
    );
  end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Stop shipping answer keys to the browser.
--    Grading is server-side, so the client only needs the displayable payload.
--    `payload` (with answer / answerText / correctId / correctText) stays on
--    the table for submit_answer and is no longer readable by clients.
-- ---------------------------------------------------------------------------
alter table public.exercises
  add column if not exists payload_public jsonb
  generated always as (
    payload - 'answer'::text - 'answerText'::text - 'correctId'::text - 'correctText'::text
  ) stored;

revoke select on public.exercises from anon, authenticated;
grant select (id, level_id, position, type, prompt, payload_public)
  on public.exercises to anon, authenticated;
