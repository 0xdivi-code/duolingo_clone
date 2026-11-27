create temp table results (step int, name text, outcome text);
grant all on results to authenticated;

do $t$
declare
  u uuid := '22222222-2222-2222-2222-222222222222';
  s1 uuid; s2 uuid; s3 uuid;
  l1 uuid; l2 uuid; l4 uuid;
  ex_choice uuid; correct_opt text; r jsonb; caught text;
  xp1 int; xp2 int; xp3 int;
begin
  delete from auth.users where id = u;
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                          email_confirmed_at, created_at, updated_at,
                          raw_app_meta_data, raw_user_meta_data)
  values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          'prog-test@example.com', crypt('x', gen_salt('bf')), now(), now(), now(),
          jsonb_build_object('provider','email','providers',jsonb_build_array('email')),
          '{}'::jsonb);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select l.id into l1 from public.levels l join public.units un on un.id=l.unit_id where un.position=1 and l.position=1;
  select l.id into l2 from public.levels l join public.units un on un.id=l.unit_id where un.position=1 and l.position=2;
  select l.id into l4 from public.levels l join public.units un on un.id=l.unit_id where un.position=2 and l.position=1;

  begin
    perform public.start_lesson(l2);
    insert into results values (1,'locked level (same unit) rejected','FAIL started');
  exception when others then
    insert into results values (1,'locked level (same unit) rejected', SQLERRM);
  end;

  begin
    perform public.start_lesson(l4);
    insert into results values (2,'locked level (next unit) rejected','FAIL started');
  exception when others then
    insert into results values (2,'locked level (next unit) rejected', SQLERRM);
  end;

  r := public.start_lesson(l1); s1 := (r->>'session_id')::uuid;
  insert into results values (3,'first lesson starts', coalesce(r->>'session_id','FAIL'));
  insert into results values (4,'start_lesson has no hearts field', case when r ? 'hearts' then 'FAIL still returns hearts' else 'ok' end);

  select e.id, e.payload->>'correctId' into ex_choice, correct_opt
    from public.exercises e where e.level_id=l1 and e.type='multiple_choice' limit 1;

  r := public.submit_answer(s1, ex_choice, jsonb_build_object('optionId','nope'));
  insert into results values (5,'wrong answer returns correct=false', (r->>'correct'));
  r := public.submit_answer(s1, ex_choice, jsonb_build_object('optionId','nope'));
  r := public.submit_answer(s1, ex_choice, jsonb_build_object('optionId','nope'));
  insert into results values (6,'3 wrong retries do not raise','ok');
  insert into results values (7,'submit_answer has no hearts field', case when r ? 'hearts' then 'FAIL still returns hearts' else 'ok' end);
  insert into results values (8,'mistakes after 3 retries', (select mistakes::text from public.lesson_sessions where id=s1));

  r := public.submit_answer(s1, ex_choice, jsonb_build_object('optionId', correct_opt));
  insert into results values (9,'correct after retries true', (r->>'correct'));
  insert into results values (10,'correct count', (select correct::text from public.lesson_sessions where id=s1));
  insert into results values (11,'mistakes still 1 after correct', (select mistakes::text from public.lesson_sessions where id=s1));

  r := public.finish_lesson(s1);
  xp1 := (select total_xp from public.user_stats where user_id=u);
  insert into results values (12,'finish award (1 mistake)', (r->>'xp_earned') || ' xp, total ' || xp1);
  insert into results values (13,'finish result has no gems', case when r ? 'gems_earned' then 'FAIL still returns gems' else 'ok' end);

  begin
    perform public.finish_lesson(s1);
    insert into results values (14,'double finish rejected','FAIL allowed');
  exception when others then
    insert into results values (14,'double finish rejected', SQLERRM);
  end;
  xp2 := (select total_xp from public.user_stats where user_id=u);
  insert into results values (15,'xp unchanged after rejected double finish', case when xp1=xp2 then 'ok '||xp2 else 'FAIL '||xp1||' to '||xp2 end);

  r := public.start_lesson(l2); s2 := (r->>'session_id')::uuid;
  insert into results values (16,'next level unlocked after completion','ok');

  r := public.start_lesson(l1); s3 := (r->>'session_id')::uuid;
  insert into results values (17,'completed lesson replayable','ok');
  r := public.finish_lesson(s3);
  xp3 := (select total_xp from public.user_stats where user_id=u);
  insert into results values (18,'replay awards xp again', (r->>'xp_earned')||' xp, total '||xp3);
  insert into results values (19,'progress rows (no dup per level)', (select count(*)::text from public.user_progress where user_id=u));
  insert into results values (20,'daily_activity rows (one per day)', (select count(*)::text from public.daily_activity where user_id=u));
  insert into results values (21,'best_score recorded', (select best_score::text from public.user_progress where user_id=u and level_id=l1));
  insert into results values (22,'crowns not inflated by replay', (select crowns::text from public.user_progress where user_id=u and level_id=l1));
end $t$;

select step, name, outcome from results order by step;
