begin;

create extension if not exists pgtap with schema extensions;

select plan(20);

select has_table('public', 'user_ai_credentials', 'Credential table exists');
select has_column('public', 'user_ai_credentials', 'encrypted_secret', 'Encrypted secret column exists');
select has_column('public', 'user_ai_credentials', 'initialization_vector', 'Initialization vector column exists');
select has_column('public', 'user_ai_credentials', 'authentication_tag', 'Authentication tag column exists');
select has_column('public', 'user_ai_credentials', 'encryption_version', 'Encryption version column exists');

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
    '21000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'credential-a@example.test',
    '',
    '{}',
    '{}',
    now(),
    now()
  ),
  (
    '21000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'credential-b@example.test',
    '',
    '{}',
    '{}',
    now(),
    now()
  );

insert into public.user_ai_credentials (
  user_id,
  provider,
  encrypted_secret,
  initialization_vector,
  authentication_tag,
  key_hint,
  encryption_version,
  validated_at
)
values (
  '21000000-0000-0000-0000-000000000002',
  'openai',
  'cipher-b',
  'abcdefghijklmnop',
  'abcdefghijklmnopqrstuvwx',
  'B234',
  1,
  now()
);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);

select is(
  (select count(*) from public.user_ai_credentials),
  0::bigint,
  'Anonymous users cannot read credentials'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '21000000-0000-0000-0000-000000000001',
  true
);

select lives_ok(
  $$
    insert into public.user_ai_credentials (
      user_id,
      provider,
      encrypted_secret,
      initialization_vector,
      authentication_tag,
      key_hint,
      encryption_version,
      validated_at
    ) values (
      auth.uid(),
      'openai',
      'cipher-a',
      'abcdefghijklmnop',
      'abcdefghijklmnopqrstuvwx',
      'A123',
      1,
      now()
    )
  $$,
  'User A stores their own ciphertext'
);

select is(
  (select count(*) from public.user_ai_credentials),
  1::bigint,
  'User A sees only their own credential'
);

select is(
  (
    select count(*)
    from public.user_ai_credentials
    where user_id = '21000000-0000-0000-0000-000000000002'
  ),
  0::bigint,
  'User A cannot read User B credential'
);

select throws_ok(
  $$
    insert into public.user_ai_credentials (
      user_id,
      provider,
      encrypted_secret,
      initialization_vector,
      authentication_tag,
      key_hint,
      encryption_version,
      validated_at
    ) values (
      auth.uid(),
      'openai',
      'duplicate',
      'abcdefghijklmnop',
      'abcdefghijklmnopqrstuvwx',
      'DUP1',
      1,
      now()
    )
  $$,
  '23505',
  null,
  'Each user has at most one OpenAI credential'
);

select lives_ok(
  $$
    update public.user_ai_credentials
    set key_hint = 'A999'
    where user_id = auth.uid() and provider = 'openai'
  $$,
  'User A updates their own credential'
);

select is(
  (
    select key_hint
    from public.user_ai_credentials
    where user_id = auth.uid() and provider = 'openai'
  ),
  'A999',
  'User A reads their updated hint'
);

select throws_ok(
  $$
    insert into public.user_ai_credentials (
      user_id,
      provider,
      encrypted_secret,
      initialization_vector,
      authentication_tag,
      key_hint,
      encryption_version,
      validated_at
    ) values (
      '21000000-0000-0000-0000-000000000002',
      'openai',
      'forged',
      'abcdefghijklmnop',
      'abcdefghijklmnopqrstuvwx',
      'NOPE',
      1,
      now()
    )
  $$,
  '42501',
  null,
  'User A cannot insert a credential for User B'
);

select throws_ok(
  $$
    update public.user_ai_credentials
    set user_id = '21000000-0000-0000-0000-000000000002'
    where user_id = auth.uid() and provider = 'openai'
  $$,
  '42501',
  null,
  'Users cannot transfer credential ownership'
);

update public.user_ai_credentials
set key_hint = 'HACK'
where user_id = '21000000-0000-0000-0000-000000000002';

reset role;

select is(
  (
    select key_hint
    from public.user_ai_credentials
    where user_id = '21000000-0000-0000-0000-000000000002'
  ),
  'B234',
  'User A cannot update User B credential'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '21000000-0000-0000-0000-000000000001',
  true
);

delete from public.user_ai_credentials
where user_id = '21000000-0000-0000-0000-000000000002';

reset role;

select is(
  (
    select count(*)
    from public.user_ai_credentials
    where user_id = '21000000-0000-0000-0000-000000000002'
  ),
  1::bigint,
  'User A cannot delete User B credential'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '21000000-0000-0000-0000-000000000001',
  true
);

select lives_ok(
  $$
    delete from public.user_ai_credentials
    where user_id = auth.uid() and provider = 'openai'
  $$,
  'User A deletes their own credential'
);

select is(
  (select count(*) from public.user_ai_credentials),
  0::bigint,
  'User A has no credential after deletion'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '21000000-0000-0000-0000-000000000002',
  true
);

select is(
  (select count(*) from public.user_ai_credentials),
  1::bigint,
  'User B can read their own credential'
);

reset role;
delete from auth.users
where id = '21000000-0000-0000-0000-000000000002';

select is(
  (
    select count(*)
    from public.user_ai_credentials
    where user_id = '21000000-0000-0000-0000-000000000002'
  ),
  0::bigint,
  'Deleting an account removes its credential'
);

select * from finish();

rollback;
