begin;

create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'records-a@example.test', '', '{}', '{}', now(), now()),
  ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'records-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values
  ('51000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'A Path 1', 'skill', '目标'),
  ('51000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'A Path 2', 'creation', '目标'),
  ('51000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000002', 'B Path', 'career', '目标');

insert into public.records (id, user_id, type, content, happened_at)
values ('52000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000002', 'trace', '用户 B 记录', now());

set local role authenticated;
select set_config('request.jwt.claim.sub', '50000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$
    insert into public.records (user_id, type, content, happened_at)
    values
      ('50000000-0000-0000-0000-000000000001', 'trace', '一次进展', now()),
      ('50000000-0000-0000-0000-000000000001', 'milestone', '一个人生节点', now()),
      ('50000000-0000-0000-0000-000000000001', 'belief', '一个新的认识', now()),
      ('50000000-0000-0000-0000-000000000001', 'correction', '一个想改变的问题', now()),
      ('50000000-0000-0000-0000-000000000001', 'achievement', '一项成就', now())
  $$,
  'All five record types are allowed'
);

select throws_ok(
  $$
    insert into public.records (user_id, type, content, happened_at)
    values ('50000000-0000-0000-0000-000000000001', 'arbitrary', '非法类型', now())
  $$,
  '23514', null, 'Arbitrary record types are rejected'
);

select is((select count(*) from public.records), 5::bigint, 'User A sees only their own records');

select lives_ok(
  $$ update public.records set content = '更新后的足迹' where type = 'trace' $$,
  'User A can update their own record'
);

select is(
  (select count(*) from public.records where id = '52000000-0000-0000-0000-000000000003'),
  0::bigint,
  'User A cannot read User B record'
);

select lives_ok(
  $$
    select public.create_record(
      'milestone', '未关联任何 Path', '2026-08-28T08:00:00Z', array[]::uuid[]
    )
  $$,
  'A record may have zero Path relations'
);

select lives_ok(
  $$
    select public.create_record(
      'achievement',
      '同时关联两条 Path',
      '2026-08-28T09:00:00Z',
      array[
        '51000000-0000-0000-0000-000000000001'::uuid,
        '51000000-0000-0000-0000-000000000002'::uuid
      ]
    )
  $$,
  'A record may relate to multiple owned Paths'
);

select is((select count(*) from public.record_path_relations), 2::bigint, 'Two owned Path relations are stored');

select throws_ok(
  $$
    select public.create_record(
      'belief',
      '越权关联',
      '2026-08-28T10:00:00Z',
      array['51000000-0000-0000-0000-000000000003'::uuid]
    )
  $$,
  '42501', null, 'Another user Path relation is rejected'
);

select throws_ok(
  $$
    update public.records
    set user_id = '50000000-0000-0000-0000-000000000002'
    where type = 'trace'
  $$,
  '42501', null, 'Users cannot change record ownership'
);

select lives_ok(
  $$ delete from public.records where content = '同时关联两条 Path' $$,
  'User A can delete their own record'
);

select is((select count(*) from public.record_path_relations), 0::bigint, 'Deleting a record cascades its Path relations');

select * from finish();
rollback;
