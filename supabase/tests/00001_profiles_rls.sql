begin;

create extension if not exists pgtap with schema extensions;

select plan(9);

insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'profile-a@example.test',
    '',
    '{}',
    '{}',
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'profile-b@example.test',
    '',
    '{}',
    '{}',
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'profile-c@example.test',
    '',
    '{}',
    '{}',
    now(),
    now()
  );

insert into public.profiles (id, nickname, onboarding_completed)
values ('10000000-0000-0000-0000-000000000002', '用户 B', true);

select has_table('public', 'profiles', 'profiles table exists');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);

select is(
  (select count(*) from public.profiles),
  0::bigint,
  'Anonymous users cannot select profiles'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '10000000-0000-0000-0000-000000000001',
  true
);

select lives_ok(
  $$
    insert into public.profiles (id, nickname)
    values ('10000000-0000-0000-0000-000000000001', '用户 A')
  $$,
  'User A can insert their own profile'
);

select is(
  (select count(*) from public.profiles),
  1::bigint,
  'User A can select only their own profile'
);

select lives_ok(
  $$
    update public.profiles
    set nickname = '用户 A 更新'
    where id = '10000000-0000-0000-0000-000000000001'
  $$,
  'User A can update their own profile'
);

select is(
  (select nickname from public.profiles where id = '10000000-0000-0000-0000-000000000001'),
  '用户 A 更新',
  'User A reads their updated profile'
);

select is(
  (select count(*) from public.profiles where id = '10000000-0000-0000-0000-000000000002'),
  0::bigint,
  'User A cannot select User B profile'
);

update public.profiles
set nickname = '被用户 A 修改'
where id = '10000000-0000-0000-0000-000000000002';

reset role;

select is(
  (select nickname from public.profiles where id = '10000000-0000-0000-0000-000000000002'),
  '用户 B',
  'User A cannot update User B profile'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '10000000-0000-0000-0000-000000000001',
  true
);

select throws_ok(
  $$
    update public.profiles
    set id = '10000000-0000-0000-0000-000000000003'
    where id = '10000000-0000-0000-0000-000000000001'
  $$,
  '42501',
  null,
  'Users cannot change profile ownership'
);

select * from finish();

rollback;
