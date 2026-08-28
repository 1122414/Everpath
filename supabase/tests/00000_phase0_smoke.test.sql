begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

select has_schema('auth', 'Auth schema exists');
select has_schema('public', 'Public schema exists');
select has_schema('extensions', 'Extensions schema exists');
select is(auth.uid(), null::uuid, 'Anonymous requests have no auth uid');

select * from finish();

rollback;
