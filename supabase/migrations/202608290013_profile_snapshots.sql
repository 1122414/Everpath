create table public.profile_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  version_number integer not null check (version_number > 0),
  captured_at timestamptz not null default clock_timestamp(),
  reason text not null check (
    reason in (
      'baseline', 'manual', 'manual_fact', 'inference_confirmed',
      'inference_rejected', 'inference_corrected', 'projection_sync'
    )
  ),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and jsonb_typeof(snapshot -> 'items') = 'array'
  ),
  unique (user_id, version_number)
);

create index profile_snapshots_user_time_idx
on public.profile_snapshots (user_id, captured_at desc, version_number desc);

alter table public.profile_snapshots enable row level security;

create policy "profile_snapshots_select_own"
on public.profile_snapshots for select to authenticated
using (user_id = (select auth.uid()));

grant select on table public.profile_snapshots to anon, authenticated;

create function public.profile_snapshot_projection(p_user_id uuid)
returns jsonb
language sql
security definer
set search_path = ''
stable
as $$
  select jsonb_build_object(
    'items', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', item.id,
          'category', item.category,
          'statement', item.statement,
          'normalizedTopic', item.normalized_topic,
          'classification', item.classification,
          'adoptionStatus', item.adoption_status,
          'evidenceStatus', item.evidence_status,
          'effectiveFrom', item.effective_from,
          'effectiveTo', item.effective_to,
          'sources', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'type', source.source_kind,
                'id', coalesce(
                  source.profile_id, source.path_id, source.path_stage_id,
                  source.record_id, source.progression_event_id,
                  source.route_version_id
                ),
                'label', case source.source_kind
                  when 'profile' then '用户主动声明'
                  when 'record' then '人生记录'
                  when 'progression_event' then '进境事件'
                  when 'route_version' then '路线版本'
                  else source.source_label
                end,
                'happenedAt', source.source_happened_at,
                'availableAtCapture', true
              )
              order by source.source_happened_at, source.id
            )
            from public.profile_item_sources source
            where source.profile_item_id = item.id
          ), '[]'::jsonb)
        )
        order by item.category, item.normalized_topic, item.statement, item.id
      ),
      '[]'::jsonb
    )
  )
  from public.profile_items item
  where item.user_id = p_user_id
    and item.adoption_status = 'adopted';
$$;

revoke all on function public.profile_snapshot_projection(uuid) from public, anon, authenticated;

create function public.append_profile_snapshot(p_user_id uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_version integer;
  created_snapshot_id uuid;
begin
  if p_reason not in (
    'baseline', 'manual', 'manual_fact', 'inference_confirmed',
    'inference_rejected', 'inference_corrected', 'projection_sync'
  ) then
    raise exception 'Invalid Profile snapshot reason' using errcode = '23514';
  end if;

  perform 1
  from public.profiles
  where id = p_user_id
  for update;
  if not found then
    raise exception 'Profile not found' using errcode = '42501';
  end if;

  select coalesce(max(version_number), 0) + 1
  into next_version
  from public.profile_snapshots
  where user_id = p_user_id;

  insert into public.profile_snapshots (
    user_id, version_number, reason, snapshot
  ) values (
    p_user_id,
    next_version,
    p_reason,
    public.profile_snapshot_projection(p_user_id)
  )
  returning id into created_snapshot_id;

  return created_snapshot_id;
end;
$$;

revoke all on function public.append_profile_snapshot(uuid, text) from public, anon, authenticated;

create function public.ensure_profile_baseline(p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_snapshot_id uuid;
begin
  select id into existing_snapshot_id
  from public.profile_snapshots
  where user_id = p_user_id
  order by version_number
  limit 1;

  if existing_snapshot_id is not null then
    return existing_snapshot_id;
  end if;
  return public.append_profile_snapshot(p_user_id, 'baseline');
end;
$$;

revoke all on function public.ensure_profile_baseline(uuid) from public, anon, authenticated;

create function public.capture_profile_snapshot(p_reason text default 'baseline')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_reason = 'baseline' then
    return public.ensure_profile_baseline(auth.uid());
  end if;
  if p_reason <> 'manual' then
    raise exception 'Unsupported user snapshot reason' using errcode = '23514';
  end if;
  return public.append_profile_snapshot(auth.uid(), p_reason);
end;
$$;

grant execute on function public.capture_profile_snapshot(text) to authenticated;

alter function public.create_profile_fact(text, text, text, timestamptz)
rename to create_profile_fact_without_snapshot;
revoke all on function public.create_profile_fact_without_snapshot(text, text, text, timestamptz)
from public, anon, authenticated;

create function public.create_profile_fact(
  p_category text,
  p_statement text,
  p_normalized_topic text,
  p_effective_from timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_item_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  perform public.ensure_profile_baseline(auth.uid());
  created_item_id := public.create_profile_fact_without_snapshot(
    p_category, p_statement, p_normalized_topic, p_effective_from
  );
  perform public.append_profile_snapshot(auth.uid(), 'manual_fact');
  return created_item_id;
end;
$$;

grant execute on function public.create_profile_fact(text, text, text, timestamptz) to authenticated;

alter function public.review_profile_inference(uuid, text, text, timestamptz)
rename to review_profile_inference_without_snapshot;
revoke all on function public.review_profile_inference_without_snapshot(uuid, text, text, timestamptz)
from public, anon, authenticated;

create function public.review_profile_inference(
  p_profile_item_id uuid,
  p_decision text,
  p_corrected_statement text,
  p_expected_updated_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  resulting_item_id uuid;
  snapshot_reason text;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  perform public.ensure_profile_baseline(auth.uid());
  resulting_item_id := public.review_profile_inference_without_snapshot(
    p_profile_item_id, p_decision, p_corrected_statement, p_expected_updated_at
  );
  snapshot_reason := case p_decision
    when 'confirm' then 'inference_confirmed'
    when 'reject' then 'inference_rejected'
    else 'inference_corrected'
  end;
  perform public.append_profile_snapshot(auth.uid(), snapshot_reason);
  return resulting_item_id;
end;
$$;

grant execute on function public.review_profile_inference(uuid, text, text, timestamptz) to authenticated;

alter function public.sync_profile_facts()
rename to sync_profile_facts_without_snapshot;
revoke all on function public.sync_profile_facts_without_snapshot()
from public, anon, authenticated;

create function public.sync_profile_facts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  before_snapshot jsonb;
  after_snapshot jsonb;
  had_snapshot boolean;
  synchronized_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  before_snapshot := public.profile_snapshot_projection(auth.uid());
  select exists(
    select 1 from public.profile_snapshots where user_id = auth.uid()
  ) into had_snapshot;

  synchronized_count := public.sync_profile_facts_without_snapshot();
  after_snapshot := public.profile_snapshot_projection(auth.uid());

  if not had_snapshot then
    perform public.append_profile_snapshot(auth.uid(), 'baseline');
  elsif before_snapshot is distinct from after_snapshot then
    perform public.append_profile_snapshot(auth.uid(), 'projection_sync');
  end if;

  return synchronized_count;
end;
$$;

grant execute on function public.sync_profile_facts() to authenticated;
