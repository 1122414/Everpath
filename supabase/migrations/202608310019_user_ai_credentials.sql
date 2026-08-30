create table public.user_ai_credentials (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider = 'openai'),
  encrypted_secret text not null check (char_length(encrypted_secret) between 1 and 8192),
  initialization_vector text not null check (char_length(initialization_vector) between 12 and 64),
  authentication_tag text not null check (char_length(authentication_tag) between 16 and 64),
  key_hint text not null check (key_hint ~ '^[[:graph:]]{4}$'),
  encryption_version smallint not null default 1 check (encryption_version = 1),
  validated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

create trigger user_ai_credentials_set_updated_at
before update on public.user_ai_credentials
for each row
execute function public.set_updated_at();

alter table public.user_ai_credentials enable row level security;

create policy "user_ai_credentials_select_own"
on public.user_ai_credentials
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "user_ai_credentials_insert_own"
on public.user_ai_credentials
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "user_ai_credentials_update_own"
on public.user_ai_credentials
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "user_ai_credentials_delete_own"
on public.user_ai_credentials
for delete
to authenticated
using ((select auth.uid()) = user_id);

grant select on table public.user_ai_credentials to anon;
grant select, insert, update, delete on table public.user_ai_credentials to authenticated;
