begin;

create extension if not exists pgtap with schema extensions;
select plan(34);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('14000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'belief-a@example.test', '', '{}', '{}', now(), now()),
  ('14000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'belief-b@example.test', '', '{}', '{}', now(), now());

insert into public.profiles (id, nickname, onboarding_completed)
values
  ('14000000-0000-0000-0000-000000000001', '信念用户 A', true),
  ('14000000-0000-0000-0000-000000000002', '信念用户 B', true);

insert into public.records (id, user_id, type, content, happened_at)
values
  ('14100000-0000-0000-0000-000000000001', '14000000-0000-0000-0000-000000000001', 'belief', '微小行动值得长期坚持', '2026-06-01T08:00:00Z'),
  ('14100000-0000-0000-0000-000000000002', '14000000-0000-0000-0000-000000000001', 'belief', '持续行动需要允许休息', '2026-07-01T08:00:00Z'),
  ('14100000-0000-0000-0000-000000000003', '14000000-0000-0000-0000-000000000001', 'belief', '反馈也是行动的一部分', '2026-08-01T08:00:00Z'),
  ('14100000-0000-0000-0000-000000000004', '14000000-0000-0000-0000-000000000002', 'belief', '用户 B 的私有信念', '2026-08-02T08:00:00Z');

select has_table('public', 'belief_topics', 'Belief topics table exists');
select has_table('public', 'belief_versions', 'Belief versions table exists');
select has_table('public', 'belief_version_sources', 'Belief version sources table exists');
select has_table('public', 'belief_topic_suggestions', 'Belief merge suggestions table exists');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.belief_topics), 0::bigint, 'Anonymous users cannot read belief topics');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '14000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$ select public.create_belief_topic(
    '行动的价值', '行动价值', '微小行动值得长期坚持',
    '2026-06-01T08:00:00Z', '14100000-0000-0000-0000-000000000001'
  ) $$,
  'Owner can import an existing belief record as a topic'
);
select is((select count(*) from public.belief_topics), 1::bigint, 'Topic import creates one topic');
select is((select version_number from public.belief_versions), 1, 'The first belief version begins at one');
select is((select change_kind from public.belief_versions), 'introduced', 'The first version is introduced');
select is(
  (select count(*) from public.belief_version_sources),
  1::bigint,
  'Imported belief keeps the exact owned record source'
);

select lives_ok(
  $$ select public.append_belief_version(
    (select id from public.belief_topics where normalized_topic = '行动价值'),
    '持续行动也需要允许休息', '2026-07-01T08:00:00Z',
    '14100000-0000-0000-0000-000000000002'
  ) $$,
  'Owner can append a revised version to the same topic'
);
select is((select max(version_number) from public.belief_versions), 2, 'Versions increase sequentially');
select is(
  (select change_kind from public.belief_versions where version_number = 2),
  'revised',
  'Later content is a revision'
);
select is(
  (select effective_to from public.belief_versions where version_number = 1),
  '2026-07-01T08:00:00Z'::timestamptz,
  'Appending closes the previous effective interval'
);
select is(
  (select content from public.belief_versions where version_number = 1),
  '微小行动值得长期坚持',
  'Appending preserves the old version text'
);
select lives_ok(
  $$ update public.belief_versions set content = '绕过版本历史' where version_number = 1 $$,
  'Direct belief version updates are safely filtered'
);
select is(
  (select content from public.belief_versions where version_number = 1),
  '微小行动值得长期坚持',
  'Authenticated users cannot overwrite an old version'
);

select throws_ok(
  $$ select public.append_belief_version(
    (select id from public.belief_topics where normalized_topic = '行动价值'),
    '越权引用', '2026-08-02T08:00:00Z',
    '14100000-0000-0000-0000-000000000004'
  ) $$,
  '42501', null, 'Cross-user belief record sources are rejected'
);
select is((select count(*) from public.belief_versions), 2::bigint, 'Rejected append is atomic');

select lives_ok(
  $$ select public.propose_belief_topic_merge(
    (select id from public.belief_topics where normalized_topic = '行动价值'),
    '行动与休息', '行动价值', '持续行动需要允许休息',
    '2026-07-01T08:00:00Z', '14100000-0000-0000-0000-000000000002'
  ) $$,
  'Owner can stage a same-topic suggestion'
);
select is((select count(*) from public.belief_versions), 2::bigint, 'An undecided merge does not mutate versions');
select is((select status from public.belief_topic_suggestions), 'pending', 'Suggestion begins pending');
select lives_ok(
  $$ select public.decide_belief_topic_suggestion(
    (select id from public.belief_topic_suggestions where status = 'pending'), 'merge'
  ) $$,
  'User can explicitly confirm the same-topic decision'
);
select is((select count(*) from public.belief_versions), 3::bigint, 'Confirmed merge appends one version');
select is(
  (select content from public.belief_versions where version_number = 1),
  '微小行动值得长期坚持',
  'Confirmed merge still preserves the introduced version'
);
select is((select status from public.belief_topic_suggestions), 'merged', 'Merge decision is recorded');

select lives_ok(
  $$ select public.propose_belief_topic_merge(
    (select id from public.belief_topics where normalized_topic = '行动价值'),
    '反馈的价值', '反馈价值', '反馈也是行动的一部分',
    '2026-08-01T08:00:00Z', '14100000-0000-0000-0000-000000000003'
  ) $$,
  'A separate-topic candidate can remain pending before decision'
);
select lives_ok(
  $$ select public.decide_belief_topic_suggestion(
    (select id from public.belief_topic_suggestions where status = 'pending'), 'separate'
  ) $$,
  'User can explicitly keep the proposed belief separate'
);
select is((select count(*) from public.belief_topics), 2::bigint, 'Separate decision creates another topic');
select is(
  (select count(*) from public.belief_versions where version_number = 1 and change_kind = 'introduced'),
  2::bigint,
  'The separate topic receives its own introduced version'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '14000000-0000-0000-0000-000000000002', true);
select is(
  (select count(*) from public.belief_topics where user_id = '14000000-0000-0000-0000-000000000001'),
  0::bigint,
  'User B cannot read User A belief topics'
);
select throws_ok(
  $$ select public.append_belief_version(
    (select id from public.belief_topics where normalized_topic = '行动价值'),
    '越权修改用户 A', now(), null
  ) $$,
  '42501', null, 'User B cannot append to User A topic'
);

reset role;
delete from auth.users where id = '14000000-0000-0000-0000-000000000001';
select is((select count(*) from public.belief_topics), 0::bigint, 'Deleting an account cascades belief topics');
select is((select count(*) from public.belief_versions), 0::bigint, 'Deleting an account cascades belief versions');

select * from finish();
rollback;
