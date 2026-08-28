create function public.is_valid_worldline_references(p_references jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  reference jsonb;
begin
  if jsonb_typeof(p_references) <> 'array'
    or jsonb_array_length(p_references) < 1
    or jsonb_array_length(p_references) > 5 then
    return false;
  end if;

  for reference in
    select value from jsonb_array_elements(p_references)
  loop
    if jsonb_typeof(reference) <> 'object'
      or not (reference ?& array['sourceType', 'sourceId', 'summary'])
      or (select count(*) from jsonb_object_keys(reference)) <> 3
      or reference ->> 'sourceType' not in ('profile', 'path', 'record')
      or coalesce(reference ->> 'sourceId', '') !~
        '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      or btrim(coalesce(reference ->> 'summary', '')) = ''
      or char_length(reference ->> 'summary') > 300 then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

create table public.worldline_sessions_lite (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  preset_world text not null check (preset_world in ('magic', 'cyberpunk', 'medieval')),
  real_references jsonb not null check (public.is_valid_worldline_references(real_references)),
  role text not null check (btrim(role) <> '' and char_length(role) <= 120),
  explanation text not null check (btrim(explanation) <> '' and char_length(explanation) <= 800),
  simulation text not null check (btrim(simulation) <> '' and char_length(simulation) <= 1200),
  created_at timestamptz not null default now()
);

create index worldline_sessions_lite_user_created_idx
on public.worldline_sessions_lite (user_id, created_at desc);

alter table public.worldline_sessions_lite enable row level security;

create policy "worldline_sessions_lite_select_own"
on public.worldline_sessions_lite for select to authenticated
using ((select auth.uid()) = user_id);

create policy "worldline_sessions_lite_insert_own"
on public.worldline_sessions_lite for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "worldline_sessions_lite_update_own"
on public.worldline_sessions_lite for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "worldline_sessions_lite_delete_own"
on public.worldline_sessions_lite for delete to authenticated
using ((select auth.uid()) = user_id);

grant select, insert, update, delete on table public.worldline_sessions_lite to authenticated;
