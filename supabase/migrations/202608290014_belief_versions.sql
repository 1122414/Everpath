create table public.belief_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (btrim(title) <> '' and char_length(title) <= 160),
  normalized_topic text not null check (
    btrim(normalized_topic) <> ''
    and char_length(normalized_topic) <= 160
    and normalized_topic = lower(btrim(normalized_topic))
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, normalized_topic)
);

create table public.belief_versions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.belief_topics (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  version_number integer not null check (version_number > 0),
  content text not null check (btrim(content) <> '' and char_length(content) <= 500),
  effective_from timestamptz not null,
  effective_to timestamptz,
  change_kind text not null check (change_kind in ('introduced', 'revised')),
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from),
  unique (topic_id, version_number)
);

create unique index belief_versions_active_topic_idx
on public.belief_versions (topic_id)
where effective_to is null;

create index belief_versions_user_time_idx
on public.belief_versions (user_id, effective_from desc, version_number desc);

create table public.belief_version_sources (
  id uuid primary key default gen_random_uuid(),
  belief_version_id uuid not null references public.belief_versions (id) on delete cascade,
  record_id uuid references public.records (id) on delete set null,
  source_label text not null default '信念记录' check (btrim(source_label) <> ''),
  source_happened_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (belief_version_id, record_id)
);

create table public.belief_topic_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  suggested_topic_id uuid not null references public.belief_topics (id) on delete cascade,
  source_record_id uuid not null references public.records (id) on delete cascade,
  proposed_title text not null check (btrim(proposed_title) <> '' and char_length(proposed_title) <= 160),
  proposed_normalized_topic text not null check (
    btrim(proposed_normalized_topic) <> ''
    and char_length(proposed_normalized_topic) <= 160
    and proposed_normalized_topic = lower(btrim(proposed_normalized_topic))
  ),
  proposed_content text not null check (btrim(proposed_content) <> '' and char_length(proposed_content) <= 500),
  proposed_effective_from timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'merged', 'separate')),
  resolved_topic_id uuid references public.belief_topics (id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (
    (status = 'pending' and decided_at is null and resolved_topic_id is null)
    or (status in ('merged', 'separate') and decided_at is not null and resolved_topic_id is not null)
  )
);

create unique index belief_topic_suggestions_pending_record_idx
on public.belief_topic_suggestions (user_id, source_record_id)
where status = 'pending';

create trigger belief_topics_set_updated_at
before update on public.belief_topics
for each row execute function public.set_updated_at();

alter table public.belief_topics enable row level security;
alter table public.belief_versions enable row level security;
alter table public.belief_version_sources enable row level security;
alter table public.belief_topic_suggestions enable row level security;

create policy "belief_topics_select_own"
on public.belief_topics for select to authenticated
using (user_id = (select auth.uid()));

create policy "belief_versions_select_own"
on public.belief_versions for select to authenticated
using (user_id = (select auth.uid()));

create policy "belief_version_sources_select_own"
on public.belief_version_sources for select to authenticated
using (
  exists (
    select 1 from public.belief_versions
    where belief_versions.id = belief_version_sources.belief_version_id
      and belief_versions.user_id = (select auth.uid())
  )
);

create policy "belief_topic_suggestions_select_own"
on public.belief_topic_suggestions for select to authenticated
using (user_id = (select auth.uid()));

grant select on table public.belief_topics, public.belief_versions,
  public.belief_version_sources, public.belief_topic_suggestions
to anon, authenticated;

create function public.insert_belief_version_source(
  p_belief_version_id uuid,
  p_user_id uuid,
  p_record_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_time timestamptz;
begin
  if p_record_id is null then
    return;
  end if;
  if not exists (
    select 1 from public.belief_versions
    where id = p_belief_version_id and user_id = p_user_id
  ) then
    raise exception 'Belief version ownership validation failed' using errcode = '42501';
  end if;
  select happened_at into source_time
  from public.records
  where id = p_record_id and user_id = p_user_id and type = 'belief';
  if source_time is null then
    raise exception 'Belief source ownership validation failed' using errcode = '42501';
  end if;
  insert into public.belief_version_sources (
    belief_version_id, record_id, source_label, source_happened_at
  ) values (
    p_belief_version_id, p_record_id, '信念记录', source_time
  );
end;
$$;

revoke all on function public.insert_belief_version_source(uuid, uuid, uuid)
from public, anon, authenticated;

create function public.create_belief_topic(
  p_title text,
  p_normalized_topic text,
  p_content text,
  p_effective_from timestamptz,
  p_record_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_topic_id uuid;
  created_version_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_title is null or btrim(p_title) = '' or char_length(btrim(p_title)) > 160
    or p_normalized_topic is null or btrim(p_normalized_topic) = ''
    or char_length(btrim(p_normalized_topic)) > 160
    or p_content is null or btrim(p_content) = '' or char_length(btrim(p_content)) > 500
    or p_effective_from is null then
    raise exception 'Belief topic content is invalid' using errcode = '23514';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Profile not found' using errcode = '42501';
  end if;

  insert into public.belief_topics (user_id, title, normalized_topic)
  values (auth.uid(), btrim(p_title), lower(btrim(p_normalized_topic)))
  returning id into created_topic_id;

  insert into public.belief_versions (
    topic_id, user_id, version_number, content, effective_from, change_kind
  ) values (
    created_topic_id, auth.uid(), 1, btrim(p_content), p_effective_from, 'introduced'
  ) returning id into created_version_id;

  perform public.insert_belief_version_source(created_version_id, auth.uid(), p_record_id);
  return created_topic_id;
end;
$$;

grant execute on function public.create_belief_topic(text, text, text, timestamptz, uuid)
to authenticated;

create function public.append_belief_version(
  p_topic_id uuid,
  p_content text,
  p_effective_from timestamptz,
  p_record_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  owned_topic public.belief_topics%rowtype;
  active_version public.belief_versions%rowtype;
  created_version_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_content is null or btrim(p_content) = '' or char_length(btrim(p_content)) > 500
    or p_effective_from is null then
    raise exception 'Belief version content is invalid' using errcode = '23514';
  end if;

  select * into owned_topic from public.belief_topics
  where id = p_topic_id and user_id = auth.uid()
  for update;
  if owned_topic.id is null then
    raise exception 'Belief topic not found' using errcode = '42501';
  end if;

  select * into active_version from public.belief_versions
  where topic_id = owned_topic.id and effective_to is null
  for update;
  if active_version.id is null then
    raise exception 'Active belief version not found' using errcode = '23514';
  end if;
  if p_effective_from < active_version.effective_from then
    raise exception 'Belief version time cannot move backward' using errcode = '23514';
  end if;

  update public.belief_versions
  set effective_to = p_effective_from
  where id = active_version.id;

  insert into public.belief_versions (
    topic_id, user_id, version_number, content, effective_from, change_kind
  ) values (
    owned_topic.id, auth.uid(), active_version.version_number + 1,
    btrim(p_content), p_effective_from, 'revised'
  ) returning id into created_version_id;

  perform public.insert_belief_version_source(created_version_id, auth.uid(), p_record_id);
  update public.belief_topics set updated_at = now() where id = owned_topic.id;
  return created_version_id;
end;
$$;

grant execute on function public.append_belief_version(uuid, text, timestamptz, uuid)
to authenticated;

create function public.propose_belief_topic_merge(
  p_suggested_topic_id uuid,
  p_proposed_title text,
  p_proposed_normalized_topic text,
  p_proposed_content text,
  p_proposed_effective_from timestamptz,
  p_source_record_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_suggestion_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.belief_topics
    where id = p_suggested_topic_id and user_id = auth.uid()
  ) or not exists (
    select 1 from public.records
    where id = p_source_record_id and user_id = auth.uid() and type = 'belief'
  ) then
    raise exception 'Belief suggestion ownership validation failed' using errcode = '42501';
  end if;
  if p_proposed_title is null or btrim(p_proposed_title) = ''
    or char_length(btrim(p_proposed_title)) > 160
    or p_proposed_normalized_topic is null or btrim(p_proposed_normalized_topic) = ''
    or char_length(btrim(p_proposed_normalized_topic)) > 160
    or p_proposed_content is null or btrim(p_proposed_content) = ''
    or char_length(btrim(p_proposed_content)) > 500
    or p_proposed_effective_from is null then
    raise exception 'Belief suggestion content is invalid' using errcode = '23514';
  end if;

  insert into public.belief_topic_suggestions (
    user_id, suggested_topic_id, source_record_id, proposed_title,
    proposed_normalized_topic, proposed_content, proposed_effective_from
  ) values (
    auth.uid(), p_suggested_topic_id, p_source_record_id, btrim(p_proposed_title),
    lower(btrim(p_proposed_normalized_topic)), btrim(p_proposed_content),
    p_proposed_effective_from
  ) returning id into created_suggestion_id;
  return created_suggestion_id;
end;
$$;

grant execute on function public.propose_belief_topic_merge(uuid, text, text, text, timestamptz, uuid)
to authenticated;

create function public.decide_belief_topic_suggestion(
  p_suggestion_id uuid,
  p_decision text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  suggestion public.belief_topic_suggestions%rowtype;
  resolved_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_decision not in ('merge', 'separate') then
    raise exception 'Invalid belief topic decision' using errcode = '23514';
  end if;

  select * into suggestion from public.belief_topic_suggestions
  where id = p_suggestion_id and user_id = auth.uid()
  for update;
  if suggestion.id is null then
    raise exception 'Belief topic suggestion not found' using errcode = '42501';
  end if;
  if suggestion.status <> 'pending' then
    raise exception 'Belief topic suggestion was already decided' using errcode = '40001';
  end if;

  if p_decision = 'merge' then
    perform public.append_belief_version(
      suggestion.suggested_topic_id,
      suggestion.proposed_content,
      suggestion.proposed_effective_from,
      suggestion.source_record_id
    );
    resolved_id := suggestion.suggested_topic_id;
  else
    resolved_id := public.create_belief_topic(
      suggestion.proposed_title,
      suggestion.proposed_normalized_topic,
      suggestion.proposed_content,
      suggestion.proposed_effective_from,
      suggestion.source_record_id
    );
  end if;

  update public.belief_topic_suggestions
  set status = case when p_decision = 'merge' then 'merged' else 'separate' end,
      resolved_topic_id = resolved_id,
      decided_at = now()
  where id = suggestion.id;
  return resolved_id;
end;
$$;

grant execute on function public.decide_belief_topic_suggestion(uuid, text)
to authenticated;
