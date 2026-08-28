create table public.companion_resource_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  stage_id uuid not null references public.path_stages (id) on delete cascade,
  title text not null check (btrim(title) <> ''),
  url text not null check (url ~ '^https://[^[:space:]]+$'),
  provider text not null check (btrim(provider) <> ''),
  category text not null check (
    category in (
      'music-theory', 'guitar-practice', 'web-foundations',
      'web-accessibility', 'behavior-change', 'task-starting'
    )
  ),
  reason text not null check (btrim(reason) <> ''),
  suggested_use text not null check (btrim(suggested_use) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index companion_resource_recommendations_path_created_idx
on public.companion_resource_recommendations (path_id, created_at desc);

create function public.validate_companion_resource_recommendation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'resource recommendation owner mismatch' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.paths
    where id = new.path_id and user_id = new.user_id
  ) then
    raise exception 'resource Path ownership validation failed' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.path_stages
    where id = new.stage_id
      and path_id = new.path_id
      and is_active
  ) then
    raise exception 'resource stage must be active and belong to the Path' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger companion_resource_recommendations_validate
before insert or update on public.companion_resource_recommendations
for each row
execute function public.validate_companion_resource_recommendation();

create trigger companion_resource_recommendations_set_updated_at
before update on public.companion_resource_recommendations
for each row
execute function public.set_updated_at();

alter table public.companion_resource_recommendations enable row level security;

create policy "companion_resource_recommendations_select_own"
on public.companion_resource_recommendations for select to authenticated
using (user_id = (select auth.uid()));

create policy "companion_resource_recommendations_insert_own"
on public.companion_resource_recommendations for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "companion_resource_recommendations_update_own"
on public.companion_resource_recommendations for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "companion_resource_recommendations_delete_own"
on public.companion_resource_recommendations for delete to authenticated
using (user_id = (select auth.uid()));

grant select on table public.companion_resource_recommendations to anon;
grant select, insert, update, delete on table public.companion_resource_recommendations to authenticated;
