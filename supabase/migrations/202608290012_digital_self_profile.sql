create table public.profile_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (
    category in (
      'life_stage', 'skill', 'interest', 'active_path', 'completed_path',
      'correction', 'belief', 'experience', 'achievement', 'preference'
    )
  ),
  statement text not null check (btrim(statement) <> '' and char_length(statement) <= 500),
  normalized_topic text not null check (
    btrim(normalized_topic) <> ''
    and char_length(normalized_topic) <= 160
    and normalized_topic = lower(btrim(normalized_topic))
  ),
  classification text not null check (
    classification in ('user_fact', 'evidence_inference', 'uncertain_inference')
  ),
  adoption_status text not null check (
    adoption_status in ('pending', 'adopted', 'rejected', 'corrected', 'archived')
  ),
  evidence_status text not null default 'supported' check (
    evidence_status in ('supported', 'missing')
  ),
  created_by text not null check (created_by in ('user', 'system_projection', 'ai')),
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  supersedes_item_id uuid references public.profile_items (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from),
  check (
    (
      classification = 'user_fact'
      and created_by in ('user', 'system_projection')
      and adoption_status in ('adopted', 'archived')
    )
    or (
      classification in ('evidence_inference', 'uncertain_inference')
      and created_by = 'ai'
      and adoption_status in ('pending', 'adopted', 'rejected', 'corrected', 'archived')
    )
  )
);

create table public.profile_item_sources (
  id uuid primary key default gen_random_uuid(),
  profile_item_id uuid not null references public.profile_items (id) on delete cascade,
  source_kind text not null check (
    source_kind in ('profile', 'path', 'path_stage', 'record', 'progression_event', 'route_version')
  ),
  profile_id uuid references public.profiles (id) on delete cascade,
  path_id uuid references public.paths (id) on delete cascade,
  path_stage_id uuid references public.path_stages (id) on delete cascade,
  record_id uuid references public.records (id) on delete cascade,
  progression_event_id uuid references public.progression_events (id) on delete cascade,
  route_version_id uuid references public.path_route_versions (id) on delete cascade,
  source_label text not null check (btrim(source_label) <> '' and char_length(source_label) <= 160),
  source_happened_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (
    num_nonnulls(
      profile_id, path_id, path_stage_id, record_id,
      progression_event_id, route_version_id
    ) = 1
  ),
  check (
    (source_kind = 'profile' and profile_id is not null)
    or (source_kind = 'path' and path_id is not null)
    or (source_kind = 'path_stage' and path_stage_id is not null)
    or (source_kind = 'record' and record_id is not null)
    or (source_kind = 'progression_event' and progression_event_id is not null)
    or (source_kind = 'route_version' and route_version_id is not null)
  )
);

create table public.profile_inference_reviews (
  id uuid primary key default gen_random_uuid(),
  profile_item_id uuid not null references public.profile_items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  decision text not null check (decision in ('confirm', 'reject', 'correct')),
  original_statement text not null check (btrim(original_statement) <> ''),
  corrected_statement text,
  created_at timestamptz not null default now(),
  check (
    (decision = 'correct' and corrected_statement is not null and btrim(corrected_statement) <> '')
    or (decision in ('confirm', 'reject') and corrected_statement is null)
  )
);

create index profile_items_user_status_idx
on public.profile_items (user_id, adoption_status, category, updated_at desc);

create index profile_items_user_topic_idx
on public.profile_items (user_id, normalized_topic, effective_from desc);

create unique index profile_items_projection_active_idx
on public.profile_items (user_id, category, normalized_topic)
where created_by = 'system_projection' and adoption_status = 'adopted';

create unique index profile_item_sources_unique_idx
on public.profile_item_sources (
  profile_item_id,
  source_kind,
  coalesce(
    profile_id, path_id, path_stage_id, record_id,
    progression_event_id, route_version_id
  )
);

create index profile_item_sources_item_idx
on public.profile_item_sources (profile_item_id, source_happened_at desc);

create index profile_inference_reviews_item_idx
on public.profile_inference_reviews (profile_item_id, created_at desc);

create trigger profile_items_set_updated_at
before update on public.profile_items
for each row
execute function public.set_updated_at();

create function public.validate_profile_item_supersession()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.supersedes_item_id is not null and not exists (
    select 1
    from public.profile_items previous_item
    where previous_item.id = new.supersedes_item_id
      and previous_item.user_id = new.user_id
  ) then
    raise exception 'Superseded Profile item must have the same owner' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger profile_items_validate_supersession
before insert or update of supersedes_item_id, user_id on public.profile_items
for each row
execute function public.validate_profile_item_supersession();

create function public.mark_profile_item_evidence_missing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profile_item_sources
    where profile_item_id = old.profile_item_id
  ) then
    update public.profile_items
    set evidence_status = 'missing'
    where id = old.profile_item_id;
  end if;
  return old;
end;
$$;

create trigger profile_item_sources_mark_missing
after delete on public.profile_item_sources
for each row
execute function public.mark_profile_item_evidence_missing();

alter table public.profile_items enable row level security;
alter table public.profile_item_sources enable row level security;
alter table public.profile_inference_reviews enable row level security;

create policy "profile_items_select_own"
on public.profile_items for select to authenticated
using (user_id = (select auth.uid()));

create policy "profile_item_sources_select_own"
on public.profile_item_sources for select to authenticated
using (
  exists (
    select 1
    from public.profile_items
    where profile_items.id = profile_item_sources.profile_item_id
      and profile_items.user_id = (select auth.uid())
  )
);

create policy "profile_inference_reviews_select_own"
on public.profile_inference_reviews for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.profile_items
    where profile_items.id = profile_inference_reviews.profile_item_id
      and profile_items.user_id = (select auth.uid())
  )
);

grant select on table public.profile_items, public.profile_item_sources, public.profile_inference_reviews to anon;
grant select on table public.profile_items, public.profile_item_sources, public.profile_inference_reviews to authenticated;

create function public.profile_source_details(
  p_user_id uuid,
  p_source_kind text,
  p_source_id uuid
)
returns table (source_label text, source_happened_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_label text;
  resolved_time timestamptz;
begin
  if p_source_kind = 'profile' then
    select '用户主动声明', updated_at
    into resolved_label, resolved_time
    from public.profiles
    where id = p_source_id and id = p_user_id;
  elsif p_source_kind = 'path' then
    select left(title, 160), updated_at
    into resolved_label, resolved_time
    from public.paths
    where id = p_source_id and user_id = p_user_id;
  elsif p_source_kind = 'path_stage' then
    select left(path_stages.title, 160), path_stages.updated_at
    into resolved_label, resolved_time
    from public.path_stages
    join public.paths on paths.id = path_stages.path_id
    where path_stages.id = p_source_id and paths.user_id = p_user_id;
  elsif p_source_kind = 'record' then
    select left(content, 160), happened_at
    into resolved_label, resolved_time
    from public.records
    where id = p_source_id and user_id = p_user_id;
  elsif p_source_kind = 'progression_event' then
    select left(reason, 160), happened_at
    into resolved_label, resolved_time
    from public.progression_events
    where id = p_source_id and user_id = p_user_id;
  elsif p_source_kind = 'route_version' then
    select left(reason, 160), created_at
    into resolved_label, resolved_time
    from public.path_route_versions
    where id = p_source_id and user_id = p_user_id;
  else
    raise exception 'Unsupported Profile source type' using errcode = '23514';
  end if;

  if resolved_label is null or resolved_time is null then
    raise exception 'Profile source ownership validation failed' using errcode = '42501';
  end if;

  return query select resolved_label, resolved_time;
end;
$$;

revoke all on function public.profile_source_details(uuid, text, uuid) from public, anon, authenticated;

create function public.insert_profile_item_source(
  p_profile_item_id uuid,
  p_user_id uuid,
  p_source_kind text,
  p_source_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_label text;
  resolved_time timestamptz;
begin
  if not exists (
    select 1
    from public.profile_items
    where id = p_profile_item_id and user_id = p_user_id
  ) then
    raise exception 'Profile item ownership validation failed' using errcode = '42501';
  end if;

  select details.source_label, details.source_happened_at
  into resolved_label, resolved_time
  from public.profile_source_details(p_user_id, p_source_kind, p_source_id) details;

  insert into public.profile_item_sources (
    profile_item_id,
    source_kind,
    profile_id,
    path_id,
    path_stage_id,
    record_id,
    progression_event_id,
    route_version_id,
    source_label,
    source_happened_at
  )
  values (
    p_profile_item_id,
    p_source_kind,
    case when p_source_kind = 'profile' then p_source_id end,
    case when p_source_kind = 'path' then p_source_id end,
    case when p_source_kind = 'path_stage' then p_source_id end,
    case when p_source_kind = 'record' then p_source_id end,
    case when p_source_kind = 'progression_event' then p_source_id end,
    case when p_source_kind = 'route_version' then p_source_id end,
    resolved_label,
    resolved_time
  );
end;
$$;

revoke all on function public.insert_profile_item_source(uuid, uuid, text, uuid) from public, anon, authenticated;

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
  if p_statement is null or btrim(p_statement) = '' or char_length(btrim(p_statement)) > 500
    or p_normalized_topic is null or btrim(p_normalized_topic) = ''
    or char_length(btrim(p_normalized_topic)) > 160 then
    raise exception 'Profile fact content is invalid' using errcode = '23514';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Profile not found' using errcode = '42501';
  end if;

  insert into public.profile_items (
    user_id, category, statement, normalized_topic, classification,
    adoption_status, evidence_status, created_by, effective_from
  )
  values (
    auth.uid(), p_category, btrim(p_statement), lower(btrim(p_normalized_topic)),
    'user_fact', 'adopted', 'supported', 'user', coalesce(p_effective_from, now())
  )
  returning id into created_item_id;

  perform public.insert_profile_item_source(
    created_item_id, auth.uid(), 'profile', auth.uid()
  );

  return created_item_id;
end;
$$;

grant execute on function public.create_profile_fact(text, text, text, timestamptz) to authenticated;

create function public.create_profile_inference(
  p_category text,
  p_statement text,
  p_normalized_topic text,
  p_classification text,
  p_sources jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_item_id uuid;
  source jsonb;
  source_kind text;
  source_id uuid;
  source_count integer;
  distinct_source_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_classification not in ('evidence_inference', 'uncertain_inference') then
    raise exception 'AI can create only inference Profile items' using errcode = '23514';
  end if;
  if p_statement is null or btrim(p_statement) = '' or char_length(btrim(p_statement)) > 500
    or p_normalized_topic is null or btrim(p_normalized_topic) = ''
    or char_length(btrim(p_normalized_topic)) > 160 then
    raise exception 'Profile inference content is invalid' using errcode = '23514';
  end if;
  if jsonb_typeof(p_sources) <> 'array' then
    raise exception 'Profile inference sources must be an array' using errcode = '23514';
  end if;

  source_count := jsonb_array_length(p_sources);
  if source_count < 1 or source_count > 5
    or (p_classification = 'evidence_inference' and source_count < 2) then
    raise exception 'Profile inference evidence count is invalid' using errcode = '23514';
  end if;

  select count(*) into distinct_source_count
  from (
    select distinct value ->> 'type' as source_type, value ->> 'id' as source_id
    from jsonb_array_elements(p_sources)
  ) distinct_sources;
  if distinct_source_count <> source_count then
    raise exception 'Profile inference sources must be unique' using errcode = '23514';
  end if;

  insert into public.profile_items (
    user_id, category, statement, normalized_topic, classification,
    adoption_status, evidence_status, created_by, effective_from
  )
  values (
    auth.uid(), p_category, btrim(p_statement), lower(btrim(p_normalized_topic)),
    p_classification, 'pending', 'supported', 'ai', now()
  )
  returning id into created_item_id;

  for source in select value from jsonb_array_elements(p_sources)
  loop
    if (source - array['type', 'id']) <> '{}'::jsonb
      or not (source ?& array['type', 'id']) then
      raise exception 'Profile source shape is invalid' using errcode = '23514';
    end if;
    source_kind := source ->> 'type';
    begin
      source_id := (source ->> 'id')::uuid;
    exception when invalid_text_representation then
      raise exception 'Profile source ID is invalid' using errcode = '23514';
    end;
    perform public.insert_profile_item_source(
      created_item_id, auth.uid(), source_kind, source_id
    );
  end loop;

  return created_item_id;
end;
$$;

grant execute on function public.create_profile_inference(text, text, text, text, jsonb) to authenticated;

create function public.create_profile_inferences(p_candidates jsonb)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate jsonb;
  created_ids uuid[] := array[]::uuid[];
  created_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_candidates) <> 'array'
    or jsonb_array_length(p_candidates) > 5 then
    raise exception 'Profile candidate batch is invalid' using errcode = '23514';
  end if;

  for candidate in select value from jsonb_array_elements(p_candidates)
  loop
    if not (candidate ?& array[
      'category', 'statement', 'normalizedTopic', 'classification', 'sources'
    ]) or (candidate - array[
      'category', 'statement', 'normalizedTopic', 'classification', 'sources'
    ]) <> '{}'::jsonb then
      raise exception 'Profile candidate shape is invalid' using errcode = '23514';
    end if;

    created_id := public.create_profile_inference(
      candidate ->> 'category',
      candidate ->> 'statement',
      candidate ->> 'normalizedTopic',
      candidate ->> 'classification',
      candidate -> 'sources'
    );
    created_ids := array_append(created_ids, created_id);
  end loop;

  return created_ids;
end;
$$;

grant execute on function public.create_profile_inferences(jsonb) to authenticated;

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
  owned_item public.profile_items%rowtype;
  resulting_item_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into owned_item
  from public.profile_items
  where id = p_profile_item_id and user_id = auth.uid()
  for update;

  if owned_item.id is null then
    raise exception 'Profile inference not found' using errcode = '42501';
  end if;
  if owned_item.classification = 'user_fact' or owned_item.adoption_status <> 'pending' then
    raise exception 'Only pending inferences can be reviewed' using errcode = '23514';
  end if;
  if p_expected_updated_at is null or owned_item.updated_at <> p_expected_updated_at then
    raise exception 'Profile inference changed before review' using errcode = '40001';
  end if;
  if p_decision not in ('confirm', 'reject', 'correct') then
    raise exception 'Invalid Profile review decision' using errcode = '23514';
  end if;
  if p_decision = 'correct' and (
    p_corrected_statement is null
    or btrim(p_corrected_statement) = ''
    or char_length(btrim(p_corrected_statement)) > 500
  ) then
    raise exception 'Corrected Profile statement is invalid' using errcode = '23514';
  end if;

  insert into public.profile_inference_reviews (
    profile_item_id, user_id, decision, original_statement, corrected_statement
  )
  values (
    owned_item.id,
    auth.uid(),
    p_decision,
    owned_item.statement,
    case when p_decision = 'correct' then btrim(p_corrected_statement) end
  );

  if p_decision = 'confirm' then
    update public.profile_items
    set adoption_status = 'adopted'
    where id = owned_item.id;
    resulting_item_id := owned_item.id;
  elsif p_decision = 'reject' then
    update public.profile_items
    set adoption_status = 'rejected', effective_to = now()
    where id = owned_item.id;
    resulting_item_id := owned_item.id;
  else
    update public.profile_items
    set adoption_status = 'corrected', effective_to = now()
    where id = owned_item.id;

    insert into public.profile_items (
      user_id, category, statement, normalized_topic, classification,
      adoption_status, evidence_status, created_by, effective_from,
      supersedes_item_id
    )
    values (
      auth.uid(), owned_item.category, btrim(p_corrected_statement),
      owned_item.normalized_topic, 'user_fact', 'adopted', 'supported',
      'user', now(), owned_item.id
    )
    returning id into resulting_item_id;

    perform public.insert_profile_item_source(
      resulting_item_id, auth.uid(), 'profile', auth.uid()
    );
  end if;

  return resulting_item_id;
end;
$$;

grant execute on function public.review_profile_inference(uuid, text, text, timestamptz) to authenticated;

create function public.sync_profile_facts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_profile record;
  source_path record;
  source_record record;
  projected_category text;
  projected_statement text;
  projected_topic text;
  projected_item_id uuid;
  inserted_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select life_stage, updated_at into current_profile
  from public.profiles
  where id = auth.uid()
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = '42501';
  end if;

  if current_profile.life_stage is not null and btrim(current_profile.life_stage) <> '' then
    projected_statement := '人生阶段：' || btrim(current_profile.life_stage);
    update public.profile_items
    set adoption_status = 'archived', effective_to = now()
    where user_id = auth.uid()
      and created_by = 'system_projection'
      and category = 'life_stage'
      and normalized_topic = 'life-stage'
      and adoption_status = 'adopted'
      and statement <> projected_statement;

    if not exists (
      select 1 from public.profile_items
      where user_id = auth.uid()
        and created_by = 'system_projection'
        and category = 'life_stage'
        and normalized_topic = 'life-stage'
        and adoption_status = 'adopted'
    ) then
      insert into public.profile_items (
        user_id, category, statement, normalized_topic, classification,
        adoption_status, evidence_status, created_by, effective_from
      ) values (
        auth.uid(), 'life_stage', projected_statement, 'life-stage',
        'user_fact', 'adopted', 'supported', 'system_projection',
        current_profile.updated_at
      ) returning id into projected_item_id;
      perform public.insert_profile_item_source(
        projected_item_id, auth.uid(), 'profile', auth.uid()
      );
      inserted_count := inserted_count + 1;
    end if;
  end if;

  update public.profile_items item
  set adoption_status = 'archived', effective_to = now()
  where item.user_id = auth.uid()
    and item.created_by = 'system_projection'
    and item.category = 'active_path'
    and item.adoption_status = 'adopted'
    and exists (
      select 1
      from public.profile_item_sources source
      join public.paths path on path.id = source.path_id
      where source.profile_item_id = item.id
        and path.status <> 'active'
    );

  for source_path in
    select id, title, status, updated_at
    from public.paths
    where user_id = auth.uid() and status in ('active', 'completed')
    order by created_at, id
  loop
    projected_category := case
      when source_path.status = 'active' then 'active_path'
      else 'completed_path'
    end;
    projected_statement := case
      when source_path.status = 'active' then '正在走「' || source_path.title || '」'
      else '已完成「' || source_path.title || '」'
    end;
    projected_topic := 'path:' || source_path.id::text;

    update public.profile_items
    set adoption_status = 'archived', effective_to = now()
    where user_id = auth.uid()
      and created_by = 'system_projection'
      and normalized_topic = projected_topic
      and adoption_status = 'adopted'
      and (category <> projected_category or statement <> projected_statement);

    if not exists (
      select 1 from public.profile_items
      where user_id = auth.uid()
        and created_by = 'system_projection'
        and category = projected_category
        and normalized_topic = projected_topic
        and adoption_status = 'adopted'
    ) then
      insert into public.profile_items (
        user_id, category, statement, normalized_topic, classification,
        adoption_status, evidence_status, created_by, effective_from
      ) values (
        auth.uid(), projected_category, projected_statement, projected_topic,
        'user_fact', 'adopted', 'supported', 'system_projection',
        source_path.updated_at
      ) returning id into projected_item_id;
      perform public.insert_profile_item_source(
        projected_item_id, auth.uid(), 'path', source_path.id
      );
      inserted_count := inserted_count + 1;
    end if;
  end loop;

  for source_record in
    select id, type, content, happened_at
    from public.records
    where user_id = auth.uid()
      and type in ('milestone', 'belief', 'correction', 'achievement')
    order by happened_at, created_at, id
  loop
    projected_category := case source_record.type
      when 'milestone' then 'experience'
      when 'belief' then 'belief'
      when 'correction' then 'correction'
      else 'achievement'
    end;
    projected_statement := source_record.content;
    projected_topic := 'record:' || source_record.id::text;

    update public.profile_items
    set adoption_status = 'archived', effective_to = now()
    where user_id = auth.uid()
      and created_by = 'system_projection'
      and normalized_topic = projected_topic
      and adoption_status = 'adopted'
      and (category <> projected_category or statement <> projected_statement);

    if not exists (
      select 1 from public.profile_items
      where user_id = auth.uid()
        and created_by = 'system_projection'
        and category = projected_category
        and normalized_topic = projected_topic
        and adoption_status = 'adopted'
    ) then
      insert into public.profile_items (
        user_id, category, statement, normalized_topic, classification,
        adoption_status, evidence_status, created_by, effective_from
      ) values (
        auth.uid(), projected_category, projected_statement, projected_topic,
        'user_fact', 'adopted', 'supported', 'system_projection',
        source_record.happened_at
      ) returning id into projected_item_id;
      perform public.insert_profile_item_source(
        projected_item_id, auth.uid(), 'record', source_record.id
      );
      inserted_count := inserted_count + 1;
    end if;
  end loop;

  return inserted_count;
end;
$$;

grant execute on function public.sync_profile_facts() to authenticated;
