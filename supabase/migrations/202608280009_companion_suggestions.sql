create function public.companion_actions_are_valid(
  value jsonb,
  available_minutes integer
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  action jsonb;
  action_minutes integer;
  total_minutes integer := 0;
begin
  if available_minutes not between 5 and 240
    or jsonb_typeof(value) <> 'array'
    or jsonb_array_length(value) not between 1 and 3 then
    return false;
  end if;

  for action in select item from jsonb_array_elements(value) as entries(item)
  loop
    if jsonb_typeof(action) <> 'object'
      or (action - array['title', 'why', 'minutes', 'evidencePrompt']) <> '{}'::jsonb
      or btrim(action ->> 'title') = ''
      or btrim(action ->> 'why') = ''
      or btrim(action ->> 'evidencePrompt') = ''
      or jsonb_typeof(action -> 'minutes') <> 'number' then
      return false;
    end if;

    action_minutes := (action ->> 'minutes')::integer;
    if action_minutes not between 5 and 240 then
      return false;
    end if;
    total_minutes := total_minutes + action_minutes;
  end loop;

  return total_minutes <= available_minutes;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$$;

create table public.companion_suggestion_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  stage_id uuid not null references public.path_stages (id) on delete cascade,
  available_minutes integer not null check (available_minutes between 5 and 240),
  context_note text not null check (btrim(context_note) <> ''),
  actions jsonb not null,
  evidence_record_ids uuid[] not null default array[]::uuid[]
    check (cardinality(evidence_record_ids) <= 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (public.companion_actions_are_valid(actions, available_minutes))
);

create index companion_suggestion_sessions_path_created_idx
on public.companion_suggestion_sessions (path_id, created_at desc);

create function public.validate_companion_suggestion_session()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  requested_evidence_count integer;
  valid_evidence_count integer;
begin
  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'suggestion session owner mismatch' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.paths
    where id = new.path_id and user_id = new.user_id
  ) then
    raise exception 'suggestion Path ownership validation failed' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.path_stages
    where id = new.stage_id
      and path_id = new.path_id
      and is_active
  ) then
    raise exception 'suggestion stage must be active and belong to the Path' using errcode = '23514';
  end if;

  select count(distinct evidence_id)
  into requested_evidence_count
  from unnest(new.evidence_record_ids) as requested(evidence_id);

  if requested_evidence_count <> cardinality(new.evidence_record_ids) then
    raise exception 'suggestion evidence IDs must be unique' using errcode = '23514';
  end if;

  select count(*)
  into valid_evidence_count
  from public.records
  join public.record_path_relations
    on record_path_relations.record_id = records.id
  where records.id = any(new.evidence_record_ids)
    and records.user_id = new.user_id
    and records.type = 'trace'
    and record_path_relations.path_id = new.path_id;

  if valid_evidence_count <> requested_evidence_count then
    raise exception 'suggestion evidence must be owned Trace records for the Path' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger companion_suggestion_sessions_validate
before insert or update on public.companion_suggestion_sessions
for each row
execute function public.validate_companion_suggestion_session();

create trigger companion_suggestion_sessions_set_updated_at
before update on public.companion_suggestion_sessions
for each row
execute function public.set_updated_at();

alter table public.companion_suggestion_sessions enable row level security;

create policy "companion_suggestion_sessions_select_own"
on public.companion_suggestion_sessions for select to authenticated
using (user_id = (select auth.uid()));

create policy "companion_suggestion_sessions_insert_own"
on public.companion_suggestion_sessions for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "companion_suggestion_sessions_update_own"
on public.companion_suggestion_sessions for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "companion_suggestion_sessions_delete_own"
on public.companion_suggestion_sessions for delete to authenticated
using (user_id = (select auth.uid()));

grant select on table public.companion_suggestion_sessions to anon;
grant select, insert, update, delete on table public.companion_suggestion_sessions to authenticated;
