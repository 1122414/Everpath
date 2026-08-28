create table public.paths (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (btrim(title) <> ''),
  type text not null check (
    type in ('skill', 'cultivation', 'career', 'body', 'creation', 'exploration')
  ),
  goal text not null check (btrim(goal) <> ''),
  status text not null default 'active' check (status in ('active', 'paused', 'completed')),
  current_stage_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.path_stages (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.paths (id) on delete cascade,
  position integer not null check (position > 0),
  title text not null check (btrim(title) <> ''),
  description text,
  completion_criteria text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (path_id, position)
);

alter table public.paths
add constraint paths_current_stage_id_fkey
foreign key (current_stage_id)
references public.path_stages (id)
on delete set null;

create index paths_user_status_idx on public.paths (user_id, status, updated_at desc);
create index path_stages_path_position_idx on public.path_stages (path_id, position);

create trigger paths_set_updated_at
before update on public.paths
for each row
execute function public.set_updated_at();

create trigger path_stages_set_updated_at
before update on public.path_stages
for each row
execute function public.set_updated_at();

create function public.validate_path_current_stage()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.current_stage_id is not null and not exists (
    select 1
    from public.path_stages
    where id = new.current_stage_id
      and path_id = new.id
  ) then
    raise exception 'current stage must belong to the Path' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger paths_validate_current_stage
before insert or update of current_stage_id on public.paths
for each row
execute function public.validate_path_current_stage();

alter table public.paths enable row level security;
alter table public.path_stages enable row level security;

create policy "paths_select_own"
on public.paths for select to authenticated
using ((select auth.uid()) = user_id);

create policy "paths_insert_own"
on public.paths for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "paths_update_own"
on public.paths for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "paths_delete_own"
on public.paths for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "path_stages_select_own"
on public.path_stages for select to authenticated
using (
  exists (
    select 1 from public.paths
    where paths.id = path_stages.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_stages_insert_own"
on public.path_stages for insert to authenticated
with check (
  exists (
    select 1 from public.paths
    where paths.id = path_stages.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_stages_update_own"
on public.path_stages for update to authenticated
using (
  exists (
    select 1 from public.paths
    where paths.id = path_stages.path_id
      and paths.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.paths
    where paths.id = path_stages.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_stages_delete_own"
on public.path_stages for delete to authenticated
using (
  exists (
    select 1 from public.paths
    where paths.id = path_stages.path_id
      and paths.user_id = (select auth.uid())
  )
);

grant select on table public.paths, public.path_stages to anon;
grant select, insert, update, delete on table public.paths, public.path_stages to authenticated;

create function public.create_path_with_stages(
  p_title text,
  p_type text,
  p_goal text,
  p_stages jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  created_path_id uuid;
  created_stage_id uuid;
  first_stage_id uuid;
  stage jsonb;
  stage_position integer;
  stage_title text;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if jsonb_typeof(p_stages) <> 'array'
    or jsonb_array_length(p_stages) < 2
    or jsonb_array_length(p_stages) > 8 then
    raise exception 'Path requires 2 to 8 stages' using errcode = '23514';
  end if;

  if (
    select count(distinct lower(btrim(value ->> 'title')))
    from jsonb_array_elements(p_stages)
  ) <> jsonb_array_length(p_stages) then
    raise exception 'Stage titles must be unique' using errcode = '23514';
  end if;

  insert into public.paths (user_id, title, type, goal)
  values (auth.uid(), btrim(p_title), p_type, btrim(p_goal))
  returning id into created_path_id;

  for stage, stage_position in
    select value, ordinality::integer
    from jsonb_array_elements(p_stages) with ordinality
  loop
    stage_title := btrim(stage ->> 'title');
    if stage_title is null or stage_title = '' then
      raise exception 'Stage title is required' using errcode = '23514';
    end if;

    insert into public.path_stages (
      path_id,
      position,
      title,
      description,
      completion_criteria
    )
    values (
      created_path_id,
      stage_position,
      stage_title,
      nullif(btrim(stage ->> 'description'), ''),
      nullif(btrim(stage ->> 'completionCriteria'), '')
    )
    returning id into created_stage_id;

    if stage_position = 1 then
      first_stage_id := created_stage_id;
    end if;
  end loop;

  update public.paths
  set current_stage_id = first_stage_id
  where id = created_path_id;

  return created_path_id;
end;
$$;

grant execute on function public.create_path_with_stages(text, text, text, jsonb) to authenticated;
