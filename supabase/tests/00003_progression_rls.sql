begin;

create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'progress-a@example.test', '', '{}', '{}', now(), now()),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'progress-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values
  ('31000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '用户 A Path', 'skill', '目标 A'),
  ('31000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', '用户 B Path', 'career', '目标 B');

insert into public.path_stages (id, path_id, position, title)
values
  ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', 1, 'A 阶段一'),
  ('32000000-0000-0000-0000-000000000002', '31000000-0000-0000-0000-000000000001', 2, 'A 阶段二'),
  ('32000000-0000-0000-0000-000000000003', '31000000-0000-0000-0000-000000000001', 3, 'A 阶段三'),
  ('32000000-0000-0000-0000-000000000004', '31000000-0000-0000-0000-000000000002', 1, 'B 阶段一');

update public.paths
set current_stage_id = case id
  when '31000000-0000-0000-0000-000000000001' then '32000000-0000-0000-0000-000000000001'::uuid
  else '32000000-0000-0000-0000-000000000004'::uuid
end
where id in (
  '31000000-0000-0000-0000-000000000001',
  '31000000-0000-0000-0000-000000000002'
);

insert into public.records (id, user_id, type, content, happened_at)
values (
  '33000000-0000-0000-0000-000000000002',
  '30000000-0000-0000-0000-000000000002',
  'trace',
  '用户 B 的足迹',
  '2026-08-27T08:00:00Z'
);

select has_table('public', 'records', 'records table exists');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.records), 0::bigint, 'Anonymous users cannot select records');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$
    insert into public.records (id, user_id, type, content, happened_at)
    values (
      '33000000-0000-0000-0000-000000000001',
      '30000000-0000-0000-0000-000000000001',
      'trace',
      '完成了第一次真实练习',
      '2026-08-28T08:00:00Z'
    )
  $$,
  'User A can create their own Trace'
);

select is((select count(*) from public.records), 1::bigint, 'User A sees only their own Trace');

select lives_ok(
  $$
    insert into public.record_path_relations (record_id, path_id)
    values ('33000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001')
  $$,
  'User A can relate their Trace to their Path'
);

select throws_ok(
  $$
    insert into public.record_path_relations (record_id, path_id)
    values ('33000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000002')
  $$,
  '42501',
  null,
  'A relation cannot target another user Path'
);

select is(
  (select count(*) from public.records where id = '33000000-0000-0000-0000-000000000002'),
  0::bigint,
  'User B Trace is not visible to User A'
);

select lives_ok(
  $$
    select public.progress_path(
      '31000000-0000-0000-0000-000000000001',
      '32000000-0000-0000-0000-000000000002',
      '我已经稳定完成基础练习',
      '2026-08-28T09:00:00Z',
      array['33000000-0000-0000-0000-000000000001'::uuid]
    )
  $$,
  'User A can progress to the exact next stage'
);

select is(
  (select current_stage_id from public.paths where id = '31000000-0000-0000-0000-000000000001'),
  '32000000-0000-0000-0000-000000000002'::uuid,
  'Progression updates the current stage atomically'
);

select is(
  (select reason from public.progression_events where path_id = '31000000-0000-0000-0000-000000000001'),
  '我已经稳定完成基础练习',
  'Progression appends a reasoned history event'
);

select is(
  (select count(*) from public.progression_event_traces),
  1::bigint,
  'Progression links selected Trace evidence'
);

select throws_ok(
  $$
    select public.progress_path(
      '31000000-0000-0000-0000-000000000001',
      '32000000-0000-0000-0000-000000000003',
      '   ',
      '2026-08-28T10:00:00Z',
      array[]::uuid[]
    )
  $$,
  '23514',
  null,
  'Progression reason is required'
);

select throws_ok(
  $$
    select public.progress_path(
      '31000000-0000-0000-0000-000000000001',
      '32000000-0000-0000-0000-000000000001',
      '尝试回退',
      '2026-08-28T10:00:00Z',
      array[]::uuid[]
    )
  $$,
  '23514',
  null,
  'Progression rejects a stage that is not the exact next stage'
);

select throws_ok(
  $$
    select public.progress_path(
      '31000000-0000-0000-0000-000000000001',
      '32000000-0000-0000-0000-000000000003',
      '证据不属于我',
      '2026-08-28T10:00:00Z',
      array['33000000-0000-0000-0000-000000000002'::uuid]
    )
  $$,
  '42501',
  null,
  'Progression rejects another user Trace evidence'
);

select is(
  (select current_stage_id from public.paths where id = '31000000-0000-0000-0000-000000000001'),
  '32000000-0000-0000-0000-000000000002'::uuid,
  'Invalid progression rolls back the current stage update'
);

select is(
  (select count(*) from public.progression_events where path_id = '31000000-0000-0000-0000-000000000001'),
  1::bigint,
  'Invalid progression does not append an event'
);

select is(
  (select count(*) from public.progression_event_traces),
  1::bigint,
  'Invalid progression does not append evidence links'
);

select is(
  (select count(*) from public.progression_events),
  1::bigint,
  'Progression history remains owner-scoped'
);

select is(
  (select count(*) from public.record_path_relations),
  1::bigint,
  'Record relations remain owner-scoped'
);

select * from finish();
rollback;
