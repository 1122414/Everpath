alter table public.path_stages
add constraint path_stages_path_id_id_key unique (path_id, id);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('trace')),
  content text not null check (btrim(content) <> ''),
  happened_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.record_path_relations (
  record_id uuid not null references public.records (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (record_id, path_id)
);

create table public.progression_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  from_stage_id uuid not null,
  target_stage_id uuid not null,
  reason text not null check (btrim(reason) <> ''),
  happened_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (from_stage_id <> target_stage_id),
  foreign key (path_id, from_stage_id)
    references public.path_stages (path_id, id),
  foreign key (path_id, target_stage_id)
    references public.path_stages (path_id, id)
);

create table public.progression_event_traces (
  progression_event_id uuid not null references public.progression_events (id) on delete cascade,
  record_id uuid not null references public.records (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (progression_event_id, record_id)
);

create index records_user_happened_idx on public.records (user_id, happened_at desc, created_at desc);
create index record_path_relations_path_idx on public.record_path_relations (path_id, record_id);
create index progression_events_path_happened_idx on public.progression_events (path_id, happened_at desc, created_at desc);

create trigger records_set_updated_at
before update on public.records
for each row
execute function public.set_updated_at();

alter table public.records enable row level security;
alter table public.record_path_relations enable row level security;
alter table public.progression_events enable row level security;
alter table public.progression_event_traces enable row level security;

create policy "records_select_own"
on public.records for select to authenticated
using ((select auth.uid()) = user_id);

create policy "records_insert_own"
on public.records for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "records_update_own"
on public.records for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "records_delete_own"
on public.records for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "record_path_relations_select_own"
on public.record_path_relations for select to authenticated
using (
  exists (
    select 1 from public.records
    where records.id = record_path_relations.record_id
      and records.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.paths
    where paths.id = record_path_relations.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "record_path_relations_insert_own"
on public.record_path_relations for insert to authenticated
with check (
  exists (
    select 1 from public.records
    where records.id = record_path_relations.record_id
      and records.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.paths
    where paths.id = record_path_relations.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "record_path_relations_delete_own"
on public.record_path_relations for delete to authenticated
using (
  exists (
    select 1 from public.records
    where records.id = record_path_relations.record_id
      and records.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.paths
    where paths.id = record_path_relations.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "progression_events_select_own"
on public.progression_events for select to authenticated
using ((select auth.uid()) = user_id);

create policy "progression_events_insert_own"
on public.progression_events for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.paths
    where paths.id = progression_events.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "progression_event_traces_select_own"
on public.progression_event_traces for select to authenticated
using (
  exists (
    select 1 from public.progression_events
    where progression_events.id = progression_event_traces.progression_event_id
      and progression_events.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.records
    where records.id = progression_event_traces.record_id
      and records.user_id = (select auth.uid())
  )
);

create policy "progression_event_traces_insert_own"
on public.progression_event_traces for insert to authenticated
with check (
  exists (
    select 1 from public.progression_events
    where progression_events.id = progression_event_traces.progression_event_id
      and progression_events.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.records
    where records.id = progression_event_traces.record_id
      and records.user_id = (select auth.uid())
      and records.type = 'trace'
  )
);

grant select on table public.records, public.record_path_relations, public.progression_events, public.progression_event_traces to anon;
grant select, insert, update, delete on table public.records to authenticated;
grant select, insert, delete on table public.record_path_relations to authenticated;
grant select, insert on table public.progression_events, public.progression_event_traces to authenticated;

create function public.create_trace(
  p_content text,
  p_happened_at timestamptz,
  p_path_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  created_record_id uuid;
  requested_path_count integer;
  owned_path_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if btrim(p_content) = '' then
    raise exception 'Trace content is required' using errcode = '23514';
  end if;

  select count(distinct path_id) into requested_path_count
  from unnest(coalesce(p_path_ids, array[]::uuid[])) as requested(path_id);

  select count(*) into owned_path_count
  from public.paths
  where id in (
    select distinct path_id
    from unnest(coalesce(p_path_ids, array[]::uuid[])) as requested(path_id)
  )
    and user_id = auth.uid();

  if requested_path_count <> owned_path_count then
    raise exception 'Path ownership validation failed' using errcode = '42501';
  end if;

  insert into public.records (user_id, type, content, happened_at)
  values (auth.uid(), 'trace', btrim(p_content), p_happened_at)
  returning id into created_record_id;

  insert into public.record_path_relations (record_id, path_id)
  select created_record_id, path_id
  from (
    select distinct path_id
    from unnest(coalesce(p_path_ids, array[]::uuid[])) as requested(path_id)
  ) owned_paths;

  return created_record_id;
end;
$$;

create function public.progress_path(
  p_path_id uuid,
  p_target_stage_id uuid,
  p_reason text,
  p_happened_at timestamptz,
  p_trace_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_stage_id uuid;
  current_position integer;
  target_position integer;
  created_event_id uuid;
  requested_trace_count integer;
  owned_trace_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'Progression reason is required' using errcode = '23514';
  end if;

  select paths.current_stage_id into current_stage_id
  from public.paths
  where paths.id = p_path_id
    and paths.user_id = auth.uid()
  for update;

  if current_stage_id is null then
    raise exception 'Path not found or current stage missing' using errcode = '42501';
  end if;

  select position into current_position
  from public.path_stages
  where id = current_stage_id and path_id = p_path_id;

  select position into target_position
  from public.path_stages
  where id = p_target_stage_id and path_id = p_path_id;

  if target_position is null or target_position <> current_position + 1 then
    raise exception 'Target must be the exact next stage' using errcode = '23514';
  end if;

  select count(distinct trace_id) into requested_trace_count
  from unnest(coalesce(p_trace_ids, array[]::uuid[])) as requested(trace_id);

  select count(*) into owned_trace_count
  from public.records
  where id in (
    select distinct trace_id
    from unnest(coalesce(p_trace_ids, array[]::uuid[])) as requested(trace_id)
  )
    and user_id = auth.uid()
    and type = 'trace';

  if requested_trace_count <> owned_trace_count then
    raise exception 'Trace ownership validation failed' using errcode = '42501';
  end if;

  insert into public.progression_events (
    user_id, path_id, from_stage_id, target_stage_id, reason, happened_at
  )
  values (
    auth.uid(), p_path_id, current_stage_id, p_target_stage_id, btrim(p_reason), p_happened_at
  )
  returning id into created_event_id;

  insert into public.progression_event_traces (progression_event_id, record_id)
  select created_event_id, trace_id
  from (
    select distinct trace_id
    from unnest(coalesce(p_trace_ids, array[]::uuid[])) as requested(trace_id)
  ) traces;

  update public.paths
  set current_stage_id = p_target_stage_id
  where id = p_path_id;

  return created_event_id;
end;
$$;

grant execute on function public.create_trace(text, timestamptz, uuid[]) to authenticated;
grant execute on function public.progress_path(uuid, uuid, text, timestamptz, uuid[]) to authenticated;
