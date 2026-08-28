begin;

create extension if not exists pgtap with schema extensions;

select plan(18);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '20000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'path-a@example.test', '', '{}', '{}', now(), now()
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'path-b@example.test', '', '{}', '{}', now(), now()
  );

insert into public.paths (id, user_id, title, type, goal)
values (
  '21000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  '用户 B 的路径',
  'career',
  '只属于用户 B'
);

insert into public.path_stages (id, path_id, position, title)
values (
  '22000000-0000-0000-0000-000000000002',
  '21000000-0000-0000-0000-000000000002',
  1,
  '用户 B 的阶段'
);

select has_table('public', 'paths', 'paths table exists');
select has_table('public', 'path_stages', 'path_stages table exists');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.paths), 0::bigint, 'Anonymous users cannot select Paths');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$
    insert into public.paths (id, user_id, title, type, goal)
    values (
      '21000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001',
      '用户 A 的路径',
      'skill',
      '建立一条真实路径'
    )
  $$,
  'User A can insert their own Path'
);

select is(
  (select count(*) from public.paths where id = '21000000-0000-0000-0000-000000000001'),
  1::bigint,
  'User A can select their own Path'
);

select lives_ok(
  $$
    insert into public.paths (user_id, title, type, goal)
    values
      ('20000000-0000-0000-0000-000000000001', '技能径', 'skill', '目标'),
      ('20000000-0000-0000-0000-000000000001', '修身径', 'cultivation', '目标'),
      ('20000000-0000-0000-0000-000000000001', '职业径', 'career', '目标'),
      ('20000000-0000-0000-0000-000000000001', '身体径', 'body', '目标'),
      ('20000000-0000-0000-0000-000000000001', '创作径', 'creation', '目标'),
      ('20000000-0000-0000-0000-000000000001', '探索径', 'exploration', '目标')
  $$,
  'All six Path types are allowed'
);

select lives_ok(
  $$
    insert into public.paths (user_id, title, type, goal, status)
    values
      ('20000000-0000-0000-0000-000000000001', 'Active', 'skill', '目标', 'active'),
      ('20000000-0000-0000-0000-000000000001', 'Paused', 'skill', '目标', 'paused'),
      ('20000000-0000-0000-0000-000000000001', 'Completed', 'skill', '目标', 'completed')
  $$,
  'All three Path statuses are allowed'
);

select lives_ok(
  $$
    update public.paths
    set title = '用户 A 的路径已更新'
    where id = '21000000-0000-0000-0000-000000000001'
  $$,
  'User A can update their own Path'
);

select is(
  (select count(*) from public.paths where id = '21000000-0000-0000-0000-000000000002'),
  0::bigint,
  'User A cannot select User B Path'
);

update public.paths
set title = '被用户 A 修改'
where id = '21000000-0000-0000-0000-000000000002';

reset role;
select is(
  (select title from public.paths where id = '21000000-0000-0000-0000-000000000002'),
  '用户 B 的路径',
  'User A cannot update User B Path'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);

select throws_ok(
  $$
    insert into public.path_stages (path_id, position, title)
    values ('21000000-0000-0000-0000-000000000002', 2, '越权阶段')
  $$,
  '42501',
  null,
  'User A cannot add a stage to User B Path'
);

select lives_ok(
  $$
    insert into public.path_stages (path_id, position, title)
    values
      ('21000000-0000-0000-0000-000000000001', 1, '第一阶段'),
      ('21000000-0000-0000-0000-000000000001', 2, '第二阶段')
  $$,
  'User A can insert ordered stages into their own Path'
);

select is(
  (select count(*) from public.path_stages where path_id = '21000000-0000-0000-0000-000000000001'),
  2::bigint,
  'User A can select their own stages'
);

select throws_ok(
  $$
    insert into public.path_stages (path_id, position, title)
    values ('21000000-0000-0000-0000-000000000001', 2, '重复位置')
  $$,
  '23505',
  null,
  'Stage positions are unique within a Path'
);

select throws_ok(
  $$
    insert into public.path_stages (path_id, position, title)
    values ('21000000-0000-0000-0000-000000000001', 3, '   ')
  $$,
  '23514',
  null,
  'Empty stage titles are rejected'
);

select throws_ok(
  $$
    update public.paths
    set user_id = '20000000-0000-0000-0000-000000000002'
    where id = '21000000-0000-0000-0000-000000000001'
  $$,
  '42501',
  null,
  'Users cannot change Path ownership'
);

select lives_ok(
  $$
    delete from public.paths
    where id = '21000000-0000-0000-0000-000000000001'
  $$,
  'User A can delete their own Path'
);

select is(
  (
    select count(*)
    from public.path_stages
    where path_id = '21000000-0000-0000-0000-000000000001'
  ),
  0::bigint,
  'Deleting a Path cascades to its stages'
);

select * from finish();

rollback;
