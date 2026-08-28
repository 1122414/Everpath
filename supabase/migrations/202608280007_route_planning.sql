alter table public.path_stages
add column is_active boolean not null default true,
add column route_revision integer not null default 1 check (route_revision > 0),
add column practice_actions jsonb not null default '[]'::jsonb
  check (
    jsonb_typeof(practice_actions) = 'array'
    and jsonb_array_length(practice_actions) <= 3
  );

alter table public.path_stages
drop constraint path_stages_path_id_position_key;

create unique index path_stages_active_position_idx
on public.path_stages (path_id, position)
where is_active;

create index path_stages_path_revision_idx
on public.path_stages (path_id, route_revision, position);

create table public.path_planning_contexts (
  path_id uuid primary key references public.paths (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  current_level text not null check (btrim(current_level) <> ''),
  weekly_minutes integer not null check (weekly_minutes between 15 and 2400),
  learning_preference text not null check (
    learning_preference in ('reading', 'practice', 'project', 'coaching', 'mixed')
  ),
  relevant_experience text not null check (btrim(relevant_experience) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.path_route_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  version_number integer not null check (version_number > 0),
  source text not null check (source in ('replanning', 'template', 'adjustment')),
  reason text not null check (btrim(reason) <> ''),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and jsonb_typeof(snapshot -> 'stages') = 'array'
    and jsonb_array_length(snapshot -> 'stages') between 1 and 8
  ),
  planning_context jsonb check (
    planning_context is null or jsonb_typeof(planning_context) = 'object'
  ),
  created_at timestamptz not null default now(),
  unique (path_id, version_number)
);

create index path_route_versions_path_created_idx
on public.path_route_versions (path_id, version_number desc);

create trigger path_planning_contexts_set_updated_at
before update on public.path_planning_contexts
for each row
execute function public.set_updated_at();

alter table public.path_planning_contexts enable row level security;
alter table public.path_route_versions enable row level security;

create policy "path_planning_contexts_select_own"
on public.path_planning_contexts for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_planning_contexts.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_planning_contexts_insert_own"
on public.path_planning_contexts for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_planning_contexts.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_planning_contexts_update_own"
on public.path_planning_contexts for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_planning_contexts.path_id
      and paths.user_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_planning_contexts.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_planning_contexts_delete_own"
on public.path_planning_contexts for delete to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_planning_contexts.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_route_versions_select_own"
on public.path_route_versions for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_route_versions.path_id
      and paths.user_id = (select auth.uid())
  )
);

create policy "path_route_versions_insert_own"
on public.path_route_versions for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.paths
    where paths.id = path_route_versions.path_id
      and paths.user_id = (select auth.uid())
  )
);

grant select on table public.path_planning_contexts, public.path_route_versions to anon;
grant select, insert, update, delete on table public.path_planning_contexts to authenticated;
grant select, insert on table public.path_route_versions to authenticated;

create function public.apply_path_route_revision(
  p_path_id uuid,
  p_title text,
  p_goal text,
  p_stages jsonb,
  p_current_stage_position integer,
  p_context jsonb,
  p_reason text,
  p_source text
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owned_user_id uuid;
  old_title text;
  old_goal text;
  old_current_stage_id uuid;
  old_current_position integer;
  old_snapshot jsonb;
  new_snapshot jsonb;
  latest_version integer;
  new_version integer;
  created_stage_id uuid;
  new_current_stage_id uuid;
  stage jsonb;
  stage_position integer;
  stage_title text;
  practice_action jsonb;
  weekly_minutes integer;
  learning_preference text;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select user_id, title, goal, current_stage_id
  into owned_user_id, old_title, old_goal, old_current_stage_id
  from public.paths
  where id = p_path_id and user_id = auth.uid()
  for update;

  if owned_user_id is null then
    raise exception 'Path not found' using errcode = '42501';
  end if;
  if p_title is null or btrim(p_title) = ''
    or p_goal is null or btrim(p_goal) = ''
    or p_reason is null or btrim(p_reason) = '' then
    raise exception 'Route title, goal and reason are required' using errcode = '23514';
  end if;
  if p_source not in ('replanning', 'template', 'adjustment') then
    raise exception 'Invalid route source' using errcode = '23514';
  end if;
  if jsonb_typeof(p_stages) <> 'array'
    or jsonb_array_length(p_stages) < 2
    or jsonb_array_length(p_stages) > 8 then
    raise exception 'Route requires 2 to 8 stages' using errcode = '23514';
  end if;
  if p_current_stage_position < 1
    or p_current_stage_position > jsonb_array_length(p_stages) then
    raise exception 'Current stage position is invalid' using errcode = '23514';
  end if;
  if (
    select count(distinct lower(btrim(value ->> 'title')))
    from jsonb_array_elements(p_stages)
  ) <> jsonb_array_length(p_stages) then
    raise exception 'Stage titles must be unique' using errcode = '23514';
  end if;

  if jsonb_typeof(p_context) <> 'object'
    or not (p_context ?& array['currentLevel', 'weeklyMinutes', 'learningPreference', 'relevantExperience'])
    or (p_context - array['currentLevel', 'weeklyMinutes', 'learningPreference', 'relevantExperience']) <> '{}'::jsonb
    or btrim(p_context ->> 'currentLevel') = ''
    or btrim(p_context ->> 'relevantExperience') = '' then
    raise exception 'Planning context is invalid' using errcode = '23514';
  end if;

  begin
    weekly_minutes := (p_context ->> 'weeklyMinutes')::integer;
  exception when invalid_text_representation then
    raise exception 'Planning minutes are invalid' using errcode = '23514';
  end;
  learning_preference := p_context ->> 'learningPreference';
  if weekly_minutes not between 15 and 2400
    or learning_preference not in ('reading', 'practice', 'project', 'coaching', 'mixed') then
    raise exception 'Planning context is out of range' using errcode = '23514';
  end if;

  for stage, stage_position in
    select value, ordinality::integer
    from jsonb_array_elements(p_stages) with ordinality
  loop
    stage_title := btrim(stage ->> 'title');
    if stage_title is null or stage_title = ''
      or btrim(stage ->> 'learningContent') = ''
      or btrim(stage ->> 'evidenceGuidance') = ''
      or jsonb_typeof(stage -> 'practiceActions') <> 'array'
      or jsonb_array_length(stage -> 'practiceActions') not between 1 and 3
      or (stage - array['title', 'learningContent', 'practiceActions', 'evidenceGuidance']) <> '{}'::jsonb then
      raise exception 'Route stage is invalid' using errcode = '23514';
    end if;
    for practice_action in select value from jsonb_array_elements(stage -> 'practiceActions')
    loop
      if jsonb_typeof(practice_action) <> 'string'
        or btrim(practice_action #>> '{}') = '' then
        raise exception 'Practice action is invalid' using errcode = '23514';
      end if;
    end loop;
  end loop;

  select position into old_current_position
  from public.path_stages
  where id = old_current_stage_id and path_id = p_path_id;

  select jsonb_build_object(
    'title', old_title,
    'goal', old_goal,
    'currentStagePosition', coalesce(old_current_position, 1),
    'stages', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'title', title,
          'learningContent', coalesce(description, ''),
          'practiceActions', practice_actions,
          'evidenceGuidance', coalesce(completion_criteria, '')
        ) order by position
      ),
      '[]'::jsonb
    )
  ) into old_snapshot
  from public.path_stages
  where path_id = p_path_id and is_active;

  select coalesce(max(version_number), 0) into latest_version
  from public.path_route_versions
  where path_id = p_path_id;

  if latest_version = 0 then
    insert into public.path_route_versions (
      user_id, path_id, version_number, source, reason, snapshot, planning_context
    ) values (
      auth.uid(), p_path_id, 1, p_source, '确认调整前的路线', old_snapshot, p_context
    );
    latest_version := 1;
  end if;
  new_version := latest_version + 1;

  update public.path_stages
  set is_active = false
  where path_id = p_path_id and is_active;

  for stage, stage_position in
    select value, ordinality::integer
    from jsonb_array_elements(p_stages) with ordinality
  loop
    insert into public.path_stages (
      path_id, position, title, description, completion_criteria,
      practice_actions, is_active, route_revision
    ) values (
      p_path_id,
      stage_position,
      btrim(stage ->> 'title'),
      btrim(stage ->> 'learningContent'),
      btrim(stage ->> 'evidenceGuidance'),
      stage -> 'practiceActions',
      true,
      new_version
    ) returning id into created_stage_id;

    if stage_position = p_current_stage_position then
      new_current_stage_id := created_stage_id;
    end if;
  end loop;

  update public.paths
  set title = btrim(p_title),
      goal = btrim(p_goal),
      current_stage_id = new_current_stage_id
  where id = p_path_id;

  insert into public.path_planning_contexts (
    path_id, user_id, current_level, weekly_minutes,
    learning_preference, relevant_experience
  ) values (
    p_path_id,
    auth.uid(),
    btrim(p_context ->> 'currentLevel'),
    weekly_minutes,
    learning_preference,
    btrim(p_context ->> 'relevantExperience')
  )
  on conflict (path_id) do update set
    current_level = excluded.current_level,
    weekly_minutes = excluded.weekly_minutes,
    learning_preference = excluded.learning_preference,
    relevant_experience = excluded.relevant_experience,
    user_id = excluded.user_id;

  new_snapshot := jsonb_build_object(
    'title', btrim(p_title),
    'goal', btrim(p_goal),
    'currentStagePosition', p_current_stage_position,
    'stages', p_stages
  );

  insert into public.path_route_versions (
    user_id, path_id, version_number, source, reason, snapshot, planning_context
  ) values (
    auth.uid(), p_path_id, new_version, p_source, btrim(p_reason), new_snapshot, p_context
  );

  return new_version;
end;
$$;

grant execute on function public.apply_path_route_revision(uuid, text, text, jsonb, integer, jsonb, text, text) to authenticated;

create or replace function public.progress_path(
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
  where id = current_stage_id and path_id = p_path_id and is_active;

  select position into target_position
  from public.path_stages
  where id = p_target_stage_id and path_id = p_path_id and is_active;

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
  ) values (
    auth.uid(), p_path_id, current_stage_id, p_target_stage_id, btrim(p_reason), p_happened_at
  ) returning id into created_event_id;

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
