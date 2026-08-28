begin;

create extension if not exists pgtap with schema extensions;
select plan(15);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('80000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'worldline-a@example.test', '', '{}', '{}', now(), now()),
  ('80000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'worldline-b@example.test', '', '{}', '{}', now(), now());

select has_table('public', 'worldline_sessions_lite', 'Worldline Lite session table exists');
select has_column('public', 'worldline_sessions_lite', 'real_references', 'Real references are stored separately');
select has_column('public', 'worldline_sessions_lite', 'simulation', 'Fiction simulation is stored separately');

set local role authenticated;
select set_config('request.jwt.claim.sub', '80000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001',
      'magic',
      '[{"sourceType":"profile","sourceId":"80000000-0000-0000-0000-000000000001","summary":"正在建立可靠的创作习惯"}]'::jsonb,
      '星图档案师',
      '现实中的持续记录映射成了整理星图的能力。',
      '你在旧塔中整理一张会随选择变化的星图。'
    )
  $$,
  'Owner can insert a valid Worldline Lite session'
);

select is(
  (select count(*) from public.worldline_sessions_lite),
  1::bigint,
  'Owner can select their own session'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000002',
      'cyberpunk',
      '[{"sourceType":"profile","sourceId":"80000000-0000-0000-0000-000000000002","summary":"越权"}]'::jsonb,
      '越权角色', '越权解释', '越权推演'
    )
  $$,
  '42501', null, 'A user cannot insert a session for another owner'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001',
      'space-opera',
      '[{"sourceType":"profile","sourceId":"80000000-0000-0000-0000-000000000001","summary":"现实"}]'::jsonb,
      '角色', '解释', '推演'
    )
  $$,
  '23514', null, 'Only required presets are accepted'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001',
      null,
      '[{"sourceType":"profile","sourceId":"80000000-0000-0000-0000-000000000001","summary":"现实"}]'::jsonb,
      '角色', '解释', '推演'
    )
  $$,
  '23502', null, 'Preset is required'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001', 'medieval', '{}'::jsonb,
      '角色', '解释', '推演'
    )
  $$,
  '23514', null, 'References must be a JSON array'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001', 'medieval', '[]'::jsonb,
      '角色', '解释', '推演'
    )
  $$,
  '23514', null, 'At least one real reference is required'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001',
      'medieval',
      '[{"sourceType":"unknown","sourceId":"id","summary":"现实"}]'::jsonb,
      '角色', '解释', '推演'
    )
  $$,
  '23514', null, 'Reference source type and ID shape are constrained'
);

select throws_ok(
  $$
    insert into public.worldline_sessions_lite (
      user_id, preset_world, real_references, role, explanation, simulation
    ) values (
      '80000000-0000-0000-0000-000000000001',
      'medieval',
      '[{"sourceType":"profile","sourceId":"80000000-0000-0000-0000-000000000001","summary":"现实","simulation":"不应混入"}]'::jsonb,
      '角色', '解释', '推演'
    )
  $$,
  '23514', null, 'Fiction fields cannot be mixed into real references'
);

reset role;
insert into public.worldline_sessions_lite (
  user_id, preset_world, real_references, role, explanation, simulation
) values (
  '80000000-0000-0000-0000-000000000002',
  'cyberpunk',
  '[{"sourceType":"profile","sourceId":"80000000-0000-0000-0000-000000000002","summary":"用户 B 现实"}]'::jsonb,
  '城市信号维护者', '用户 B 解释', '用户 B 推演'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '80000000-0000-0000-0000-000000000001', true);

select is(
  (select count(*) from public.worldline_sessions_lite),
  1::bigint,
  'User A cannot read User B session'
);

update public.worldline_sessions_lite set simulation = '被改写' where user_id = '80000000-0000-0000-0000-000000000002';
reset role;

select is(
  (select simulation from public.worldline_sessions_lite where user_id = '80000000-0000-0000-0000-000000000002'),
  '用户 B 推演',
  'A user cannot update another owner session'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '80000000-0000-0000-0000-000000000001', true);
delete from public.worldline_sessions_lite where user_id = '80000000-0000-0000-0000-000000000002';
reset role;

select is(
  (select count(*) from public.worldline_sessions_lite where user_id = '80000000-0000-0000-0000-000000000002'),
  1::bigint,
  'A user cannot delete another owner session'
);

select * from finish();
rollback;
