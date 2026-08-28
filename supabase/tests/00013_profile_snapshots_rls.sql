begin;

create extension if not exists pgtap with schema extensions;
select plan(34);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('13000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'snapshot-a@example.test', '', '{}', '{}', now(), now()),
  ('13000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'snapshot-b@example.test', '', '{}', '{}', now(), now());

insert into public.profiles (id, nickname, life_stage, current_self, onboarding_completed)
values
  ('13000000-0000-0000-0000-000000000001', '快照用户 A', '探索期', '正在验证自己的表达方式', true),
  ('13000000-0000-0000-0000-000000000002', '快照用户 B', '稳定期', '用户 B 的私有状态', true);

insert into public.records (id, user_id, type, content, happened_at)
values (
  '13100000-0000-0000-0000-000000000001',
  '13000000-0000-0000-0000-000000000001',
  'trace',
  '这段原始人生记录正文不得复制进 Profile 快照',
  '2026-08-01T08:00:00Z'
);

select has_table('public', 'profile_snapshots', 'Profile snapshots table exists');
select has_function('public', 'capture_profile_snapshot', array['text'], 'Snapshot capture RPC exists');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.profile_snapshots), 0::bigint, 'Anonymous users cannot read snapshots');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '13000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$ select public.capture_profile_snapshot('baseline') $$,
  'Owner can create the first baseline snapshot'
);
select is(
  (select count(*) from public.profile_snapshots),
  1::bigint,
  'The first baseline creates exactly one snapshot'
);
select is(
  (select version_number from public.profile_snapshots),
  1,
  'Snapshot versions begin at one'
);
select lives_ok(
  $$ select public.capture_profile_snapshot('baseline') $$,
  'Capturing the baseline again is safe'
);
select is(
  (select count(*) from public.profile_snapshots),
  1::bigint,
  'Baseline capture is idempotent'
);

select lives_ok(
  $$ select public.create_profile_fact('preference', '我偏好先写后说', '表达方式', '2026-08-02T08:00:00Z') $$,
  'Creating an explicit fact also captures a snapshot'
);
select is(
  (select count(*) from public.profile_snapshots),
  2::bigint,
  'A confirmed Profile mutation appends one snapshot'
);
select is(
  (select max(version_number) from public.profile_snapshots),
  2,
  'Snapshot version numbers increase monotonically'
);
select is(
  (select count(*) from public.profile_snapshots s, jsonb_array_elements(s.snapshot -> 'items') item
   where s.version_number = 2 and item ->> 'statement' = '我偏好先写后说'),
  1::bigint,
  'The new snapshot contains the current adopted fact'
);

select throws_ok(
  $$ select public.create_profile_fact('preference', '', '无效事实', now()) $$,
  '23514', null, 'An invalid mutation fails atomically'
);
select is(
  (select count(*) from public.profile_snapshots),
  2::bigint,
  'A failed mutation does not leave a snapshot behind'
);
select throws_ok(
  $$ insert into public.profile_snapshots (user_id, version_number, reason, snapshot)
     values ('13000000-0000-0000-0000-000000000001', 99, 'manual', '{"items":[]}'::jsonb) $$,
  '42501', null, 'Authenticated users cannot insert snapshots directly'
);
select lives_ok(
  $$ update public.profile_snapshots set reason = 'manual' where version_number = 1 $$,
  'Authenticated snapshot updates are safely filtered by RLS'
);
select lives_ok(
  $$ delete from public.profile_snapshots where version_number = 1 $$,
  'Authenticated snapshot deletes are safely filtered by RLS'
);

select lives_ok(
  $$ select public.create_profile_inference(
    'skill', '公开表达可能正在变清晰', '表达清晰度', 'uncertain_inference',
    '[{"type":"record","id":"13100000-0000-0000-0000-000000000001"}]'::jsonb
  ) $$,
  'A pending inference can be created from owned evidence'
);
select is(
  (select count(*) from public.profile_snapshots),
  2::bigint,
  'A pending inference does not change adopted Profile history'
);
select lives_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '公开表达可能正在变清晰'),
    'confirm', null,
    (select updated_at from public.profile_items where statement = '公开表达可能正在变清晰')
  ) $$,
  'Confirming an inference captures the same-transaction Profile state'
);
select is(
  (select count(*) from public.profile_snapshots),
  3::bigint,
  'Confirmation appends exactly one snapshot'
);
select is(
  (select count(*) from public.profile_snapshots s, jsonb_array_elements(s.snapshot -> 'items') item
   where s.version_number = 3 and item ->> 'statement' = '公开表达可能正在变清晰'),
  1::bigint,
  'The confirmation snapshot contains the adopted inference'
);
select is(
  (select count(*) from public.profile_snapshots s, jsonb_array_elements(s.snapshot -> 'items') item
   where s.version_number = 2 and item ->> 'statement' = '公开表达可能正在变清晰'),
  0::bigint,
  'Earlier snapshots are not rewritten by confirmation'
);

select lives_ok(
  $$ select public.create_profile_inference(
    'experience', '这次记录可能说明我开始公开表达', '公开表达起点', 'uncertain_inference',
    '[{"type":"record","id":"13100000-0000-0000-0000-000000000001"}]'::jsonb
  ) $$,
  'A second pending inference can be reviewed as a correction'
);
select lives_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '这次记录可能说明我开始公开表达'),
    'correct', '这次记录是我主动开始公开表达的时间点',
    (select updated_at from public.profile_items where statement = '这次记录可能说明我开始公开表达')
  ) $$,
  'Correction appends a new fact and a snapshot atomically'
);
select is(
  (select max(version_number) from public.profile_snapshots),
  4,
  'Correction creates the next immutable version'
);
select is(
  (select count(*) from public.profile_snapshots s, jsonb_array_elements(s.snapshot -> 'items') item
   where s.version_number = 3 and item ->> 'statement' = '这次记录是我主动开始公开表达的时间点'),
  0::bigint,
  'Correction does not inject new text into an older snapshot'
);
select is(
  (select count(*) from public.profile_snapshots s, jsonb_array_elements(s.snapshot -> 'items') item
   where s.version_number = 4 and item ->> 'statement' = '这次记录是我主动开始公开表达的时间点'),
  1::bigint,
  'The new snapshot contains the corrected user fact'
);
select ok(
  (select snapshot::text not like '%这段原始人生记录正文不得复制进 Profile 快照%'
   from public.profile_snapshots where version_number = 4),
  'Snapshots do not copy original record bodies'
);

reset role;
delete from public.records where id = '13100000-0000-0000-0000-000000000001';
select is(
  (select count(*) from public.profile_snapshots s, jsonb_array_elements(s.snapshot -> 'items') item
   where s.user_id = '13000000-0000-0000-0000-000000000001'
     and s.version_number = 3 and item ->> 'statement' = '公开表达可能正在变清晰'),
  1::bigint,
  'Deleting a source does not erase the historical statement'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '13000000-0000-0000-0000-000000000002', true);
select lives_ok(
  $$ select public.capture_profile_snapshot('baseline') $$,
  'User B can create their own baseline'
);
select is(
  (select count(*) from public.profile_snapshots where user_id = '13000000-0000-0000-0000-000000000001'),
  0::bigint,
  'User B cannot read User A snapshots'
);

reset role;
delete from auth.users where id = '13000000-0000-0000-0000-000000000002';
select is(
  (select count(*) from public.profile_snapshots where user_id = '13000000-0000-0000-0000-000000000002'),
  0::bigint,
  'Deleting an account cascades its snapshots'
);
select is(
  (select count(distinct version_number) from public.profile_snapshots where user_id = '13000000-0000-0000-0000-000000000001'),
  4::bigint,
  'All readable timepoints keep distinct version numbers'
);

select * from finish();
rollback;
