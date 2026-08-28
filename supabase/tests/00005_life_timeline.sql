begin;

create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('70000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'life-a@example.test', '', '{}', '{}', now(), now()),
  ('70000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'life-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values ('71000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', '人生 Path', 'cultivation', '目标');
insert into public.path_stages (id, path_id, position, title)
values
  ('72000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001', 1, '起点'),
  ('72000000-0000-0000-0000-000000000002', '71000000-0000-0000-0000-000000000001', 2, '深入');
update public.paths set current_stage_id = '72000000-0000-0000-0000-000000000002' where id = '71000000-0000-0000-0000-000000000001';

insert into public.records (id, user_id, type, content, happened_at, created_at)
values
  ('73000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 'milestone', '人生节点', '2026-01-01T00:00:00Z', '2026-01-01T00:00:01Z'),
  ('73000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', 'belief', '信念变化', '2026-08-28T16:30:00Z', '2026-08-28T16:30:01Z'),
  ('73000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000001', 'correction', '修正变化', '2026-06-01T00:00:00Z', '2026-06-01T00:00:01Z'),
  ('73000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000001', 'achievement', '成就 A', '2026-05-01T00:00:00Z', '2026-05-01T00:00:01Z'),
  ('73000000-0000-0000-0000-000000000005', '70000000-0000-0000-0000-000000000001', 'achievement', '成就 B', '2026-05-01T00:00:00Z', '2026-05-01T00:00:01Z'),
  ('73000000-0000-0000-0000-000000000006', '70000000-0000-0000-0000-000000000002', 'milestone', '用户 B 节点', '2026-12-01T00:00:00Z', '2026-12-01T00:00:01Z');

insert into public.record_path_relations (record_id, path_id)
values ('73000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001');

insert into public.progression_events (
  id, user_id, path_id, from_stage_id, target_stage_id, reason, happened_at, created_at
)
values (
  '74000000-0000-0000-0000-000000000001',
  '70000000-0000-0000-0000-000000000001',
  '71000000-0000-0000-0000-000000000001',
  '72000000-0000-0000-0000-000000000001',
  '72000000-0000-0000-0000-000000000002',
  '完成进境',
  '2026-08-28T16:00:00Z',
  '2026-08-28T16:00:01Z'
);

select has_function('public', 'list_life_events', array['text'], 'Life timeline function exists');

set local role authenticated;
select set_config('request.jwt.claim.sub', '70000000-0000-0000-0000-000000000001', true);

select is((select count(*) from public.list_life_events('all')), 6::bigint, 'Timeline includes only User A events');

select results_eq(
  $$ select event_kind from public.list_life_events('all') limit 2 $$,
  $$ values ('belief'::text), ('progression'::text) $$,
  'Mixed events are ordered by happened time descending'
);

select results_eq(
  $$ select id from public.list_life_events('achievement') $$,
  $$ values ('73000000-0000-0000-0000-000000000005'::uuid), ('73000000-0000-0000-0000-000000000004'::uuid) $$,
  'Identical timestamps use id descending as deterministic tiebreaker'
);

select is((select count(*) from public.list_life_events('milestone')), 1::bigint, 'Milestone filter is exact');
select is((select count(*) from public.list_life_events('progression')), 1::bigint, 'Progression filter is exact');
select is((select count(*) from public.list_life_events('belief')), 1::bigint, 'Belief filter is exact');
select is((select count(*) from public.list_life_events('correction')), 1::bigint, 'Correction filter is exact');
select is((select count(*) from public.list_life_events('achievement')), 2::bigint, 'Achievement filter is exact');

select * from finish();
rollback;
