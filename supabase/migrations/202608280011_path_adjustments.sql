create function public.path_route_snapshot_is_valid(value jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  stage jsonb;
  action jsonb;
  current_position integer;
begin
  if jsonb_typeof(value) <> 'object'
    or (value - array['title', 'goal', 'currentStagePosition', 'stages']) <> '{}'::jsonb
    or btrim(value ->> 'title') = ''
    or btrim(value ->> 'goal') = ''
    or jsonb_typeof(value -> 'currentStagePosition') <> 'number'
    or jsonb_typeof(value -> 'stages') <> 'array'
    or jsonb_array_length(value -> 'stages') not between 2 and 8 then
    return false;
  end if;

  current_position := (value ->> 'currentStagePosition')::integer;
  if current_position not between 1 and jsonb_array_length(value -> 'stages') then
    return false;
  end if;

  for stage in select item from jsonb_array_elements(value -> 'stages') as entries(item)
  loop
    if jsonb_typeof(stage) <> 'object'
      or (stage - array['title', 'learningContent', 'practiceActions', 'evidenceGuidance']) <> '{}'::jsonb
      or btrim(stage ->> 'title') = ''
      or btrim(stage ->> 'learningContent') = ''
      or btrim(stage ->> 'evidenceGuidance') = ''
      or jsonb_typeof(stage -> 'practiceActions') <> 'array'
      or jsonb_array_length(stage -> 'practiceActions') > 3 then
      return false;
    end if;
    for action in select item from jsonb_array_elements(stage -> 'practiceActions') as actions(item)
    loop
      if jsonb_typeof(action) <> 'string' or btrim(action #>> '{}') = '' then
        return false;
      end if;
    end loop;
  end loop;

  return (
    select count(distinct lower(btrim(item ->> 'title'))) = jsonb_array_length(value -> 'stages')
    from jsonb_array_elements(value -> 'stages') as entries(item)
  );
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$$;

create function public.current_path_route_snapshot(p_path_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'title', paths.title,
    'goal', paths.goal,
    'currentStagePosition', coalesce(current_stage.position, 1),
    'stages', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'title', stages.title,
            'learningContent', coalesce(stages.description, '尚未补充阶段学习内容'),
            'practiceActions', stages.practice_actions,
            'evidenceGuidance', coalesce(stages.completion_criteria, '用下一次真实行动建立证据')
          ) order by stages.position
        )
        from public.path_stages as stages
        where stages.path_id = paths.id and stages.is_active
      ),
      '[]'::jsonb
    )
  )
  from public.paths
  left join public.path_stages as current_stage
    on current_stage.id = paths.current_stage_id
   and current_stage.path_id = paths.id
   and current_stage.is_active
  where paths.id = p_path_id;
$$;

revoke all on function public.current_path_route_snapshot(uuid) from public;

create table public.path_adjustment_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  category text not null check (category in ('consistency', 'difficulty', 'scope')),
  rationale text not null check (btrim(rationale) <> ''),
  operation text not null check (btrim(operation) <> ''),
  before_snapshot jsonb not null check (public.path_route_snapshot_is_valid(before_snapshot)),
  after_snapshot jsonb not null check (public.path_route_snapshot_is_valid(after_snapshot)),
  base_path_updated_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  accepted_version_number integer check (accepted_version_number is null or accepted_version_number > 0),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (before_snapshot <> after_snapshot),
  check (
    (status = 'accepted' and accepted_version_number is not null and decided_at is not null)
    or (status = 'rejected' and accepted_version_number is null and decided_at is not null)
    or (status = 'pending' and accepted_version_number is null and decided_at is null)
  )
);

create table public.path_adjustment_proposal_traces (
  proposal_id uuid not null references public.path_adjustment_proposals (id) on delete cascade,
  record_id uuid not null references public.records (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (proposal_id, record_id)
);

create index path_adjustment_proposals_path_created_idx
on public.path_adjustment_proposals (path_id, created_at desc);

alter table public.path_adjustment_proposals enable row level security;
alter table public.path_adjustment_proposal_traces enable row level security;

create policy "path_adjustment_proposals_select_own"
on public.path_adjustment_proposals for select to authenticated
using (user_id = (select auth.uid()));

create policy "path_adjustment_proposal_traces_select_own"
on public.path_adjustment_proposal_traces for select to authenticated
using (
  exists (
    select 1 from public.path_adjustment_proposals
    where id = path_adjustment_proposal_traces.proposal_id
      and user_id = (select auth.uid())
  )
);

grant select on table public.path_adjustment_proposals, public.path_adjustment_proposal_traces to anon, authenticated;

create function public.propose_path_adjustment(
  p_path_id uuid,
  p_category text,
  p_rationale text,
  p_operation text,
  p_before_snapshot jsonb,
  p_after_snapshot jsonb,
  p_trace_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  owned_user_id uuid;
  path_updated_at timestamptz;
  current_snapshot jsonb;
  requested_trace_count integer;
  valid_trace_count integer;
  proposal_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  select user_id, updated_at into owned_user_id, path_updated_at
  from public.paths where id = p_path_id and user_id = auth.uid()
  for update;
  if owned_user_id is null then
    raise exception 'Path not found' using errcode = '42501';
  end if;
  if p_category not in ('consistency', 'difficulty', 'scope')
    or btrim(coalesce(p_rationale, '')) = ''
    or btrim(coalesce(p_operation, '')) = '' then
    raise exception 'Adjustment metadata is invalid' using errcode = '23514';
  end if;

  current_snapshot := public.current_path_route_snapshot(p_path_id);
  if not public.path_route_snapshot_is_valid(p_before_snapshot)
    or p_before_snapshot <> current_snapshot then
    raise exception 'Before snapshot does not match current route' using errcode = '23514';
  end if;
  if not public.path_route_snapshot_is_valid(p_after_snapshot)
    or p_after_snapshot = p_before_snapshot then
    raise exception 'After snapshot is invalid' using errcode = '23514';
  end if;

  select count(distinct trace_id) into requested_trace_count
  from unnest(coalesce(p_trace_ids, array[]::uuid[])) as requested(trace_id);
  if requested_trace_count < 2 or requested_trace_count <> cardinality(coalesce(p_trace_ids, array[]::uuid[])) then
    raise exception 'At least two distinct evidence Traces are required' using errcode = '23514';
  end if;
  select count(*) into valid_trace_count
  from public.records
  join public.record_path_relations on record_path_relations.record_id = records.id
  where records.id = any(p_trace_ids)
    and records.user_id = auth.uid()
    and records.type = 'trace'
    and record_path_relations.path_id = p_path_id;
  if valid_trace_count <> requested_trace_count then
    raise exception 'Trace ownership validation failed' using errcode = '42501';
  end if;

  insert into public.path_adjustment_proposals (
    user_id, path_id, category, rationale, operation,
    before_snapshot, after_snapshot, base_path_updated_at
  ) values (
    auth.uid(), p_path_id, p_category, btrim(p_rationale), btrim(p_operation),
    p_before_snapshot, p_after_snapshot, path_updated_at
  ) returning id into proposal_id;

  insert into public.path_adjustment_proposal_traces (proposal_id, record_id)
  select proposal_id, trace_id from unnest(p_trace_ids) as evidence(trace_id);
  return proposal_id;
end;
$$;

create function public.decide_path_adjustment(
  p_proposal_id uuid,
  p_decision text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  proposal public.path_adjustment_proposals%rowtype;
  path_updated_at timestamptz;
  latest_version integer;
  new_version integer;
  stage jsonb;
  stage_position integer;
  created_stage_id uuid;
  new_current_stage_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_decision not in ('accepted', 'rejected') then
    raise exception 'Invalid proposal decision' using errcode = '23514';
  end if;

  select * into proposal
  from public.path_adjustment_proposals
  where id = p_proposal_id and user_id = auth.uid()
  for update;
  if proposal.id is null then
    raise exception 'Proposal not found' using errcode = '42501';
  end if;
  if proposal.status <> 'pending' then
    raise exception 'Proposal has already been decided' using errcode = '23514';
  end if;

  select updated_at into path_updated_at
  from public.paths
  where id = proposal.path_id and user_id = auth.uid()
  for update;
  if path_updated_at is null then
    raise exception 'Path not found' using errcode = '42501';
  end if;
  if path_updated_at <> proposal.base_path_updated_at
    or public.current_path_route_snapshot(proposal.path_id) <> proposal.before_snapshot then
    raise exception 'Path changed after proposal creation' using errcode = '40001';
  end if;

  if p_decision = 'rejected' then
    update public.path_adjustment_proposals
    set status = 'rejected', decided_at = now()
    where id = proposal.id;
    return null;
  end if;

  select coalesce(max(version_number), 0) into latest_version
  from public.path_route_versions where path_id = proposal.path_id;
  if latest_version = 0 then
    insert into public.path_route_versions (
      user_id, path_id, version_number, source, reason, snapshot, planning_context
    ) values (
      auth.uid(), proposal.path_id, 1, 'adjustment', '接受调整前的路线', proposal.before_snapshot, null
    );
    latest_version := 1;
  end if;
  new_version := latest_version + 1;

  update public.path_stages set is_active = false
  where path_id = proposal.path_id and is_active;

  for stage, stage_position in
    select item, ordinality::integer
    from jsonb_array_elements(proposal.after_snapshot -> 'stages') with ordinality as entries(item, ordinality)
  loop
    insert into public.path_stages (
      path_id, position, title, description, completion_criteria,
      practice_actions, is_active, route_revision
    ) values (
      proposal.path_id, stage_position, btrim(stage ->> 'title'),
      btrim(stage ->> 'learningContent'), btrim(stage ->> 'evidenceGuidance'),
      stage -> 'practiceActions', true, new_version
    ) returning id into created_stage_id;
    if stage_position = (proposal.after_snapshot ->> 'currentStagePosition')::integer then
      new_current_stage_id := created_stage_id;
    end if;
  end loop;

  update public.paths
  set title = btrim(proposal.after_snapshot ->> 'title'),
      goal = btrim(proposal.after_snapshot ->> 'goal'),
      current_stage_id = new_current_stage_id
  where id = proposal.path_id;

  insert into public.path_route_versions (
    user_id, path_id, version_number, source, reason, snapshot, planning_context
  ) values (
    auth.uid(), proposal.path_id, new_version, 'adjustment', proposal.operation,
    proposal.after_snapshot, null
  );

  update public.path_adjustment_proposals
  set status = 'accepted', decided_at = now(), accepted_version_number = new_version
  where id = proposal.id;
  return new_version;
end;
$$;

revoke all on function public.propose_path_adjustment(uuid, text, text, text, jsonb, jsonb, uuid[]) from public;
revoke all on function public.decide_path_adjustment(uuid, text) from public;
grant execute on function public.propose_path_adjustment(uuid, text, text, text, jsonb, jsonb, uuid[]) to authenticated;
grant execute on function public.decide_path_adjustment(uuid, text) to authenticated;
