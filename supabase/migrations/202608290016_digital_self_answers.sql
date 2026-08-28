create table public.digital_self_answer_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question text not null check (btrim(question)<>'' and char_length(question)<=500),
  answer jsonb not null check (jsonb_typeof(answer)='object'),
  created_at timestamptz not null default now()
);
create table public.digital_self_answer_sources (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.digital_self_answer_sessions(id) on delete cascade,
  source_type text not null check (source_type in ('record','profile_item','belief_version','life_relation','profile_snapshot','path')),
  source_id uuid not null,
  source_label text not null check (btrim(source_label)<>'' and char_length(source_label)<=160),
  source_happened_at timestamptz not null,
  available boolean not null default true,
  created_at timestamptz not null default now(),
  unique(session_id,source_type,source_id)
);
alter table public.digital_self_answer_sessions enable row level security;
alter table public.digital_self_answer_sources enable row level security;
create policy "answer_sessions_select_own" on public.digital_self_answer_sessions for select to authenticated using(user_id=(select auth.uid()));
create policy "answer_sources_select_own" on public.digital_self_answer_sources for select to authenticated using(exists(select 1 from public.digital_self_answer_sessions where id=digital_self_answer_sources.session_id and user_id=(select auth.uid())));
grant select on table public.digital_self_answer_sessions,public.digital_self_answer_sources to anon,authenticated;

create function public.digital_self_answer_source_details(p_user_id uuid,p_source_type text,p_source_id uuid)
returns table(source_label text,source_happened_at timestamptz)
language plpgsql security definer set search_path=''
as $$
begin
  if p_source_type='record' then return query select '人生记录'::text,happened_at from public.records where id=p_source_id and user_id=p_user_id;
  elsif p_source_type='profile_item' then return query select left(statement,160),effective_from from public.profile_items where id=p_source_id and user_id=p_user_id;
  elsif p_source_type='belief_version' then return query select ('信念 v'||version_number)::text,effective_from from public.belief_versions where id=p_source_id and user_id=p_user_id;
  elsif p_source_type='life_relation' then return query select left(statement,160),created_at from public.life_relations where id=p_source_id and user_id=p_user_id;
  elsif p_source_type='profile_snapshot' then return query select ('档案版本 '||version_number)::text,captured_at from public.profile_snapshots where id=p_source_id and user_id=p_user_id;
  elsif p_source_type='path' then return query select left(title,160),updated_at from public.paths where id=p_source_id and user_id=p_user_id;
  else raise exception 'Unsupported answer source type' using errcode='23514'; end if;
end; $$;
revoke all on function public.digital_self_answer_source_details(uuid,text,uuid) from public,anon,authenticated;

create function public.save_digital_self_answer(p_question text,p_answer jsonb,p_sources jsonb)
returns uuid language plpgsql security definer set search_path=''
as $$
declare created_id uuid; source jsonb; source_count integer; observation jsonb; conflict jsonb; source_label text; source_time timestamptz;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_question is null or btrim(p_question)='' or char_length(btrim(p_question))>500 then raise exception 'Question is invalid' using errcode='23514'; end if;
  if jsonb_typeof(p_answer)<>'object' or not (p_answer ?& array['summary','observations','conflicts','insufficientEvidence','missingEvidence','diagnosticBoundary'])
    or (p_answer-array['summary','observations','conflicts','insufficientEvidence','missingEvidence','diagnosticBoundary'])<>'{}'::jsonb
    or jsonb_typeof(p_answer->'observations')<>'array' or jsonb_typeof(p_answer->'conflicts')<>'array'
    or jsonb_typeof(p_sources)<>'array' or jsonb_array_length(p_sources)>16 then raise exception 'Answer shape is invalid' using errcode='23514'; end if;
  source_count:=jsonb_array_length(p_sources);
  for observation in select value from jsonb_array_elements(p_answer->'observations') loop
    if jsonb_typeof(observation->'evidenceIndexes')<>'array' or jsonb_array_length(observation->'evidenceIndexes')<1
      or exists(select 1 from jsonb_array_elements_text(observation->'evidenceIndexes') value where value::integer<0 or value::integer>=source_count) then raise exception 'Observation citation is invalid' using errcode='23514'; end if;
  end loop;
  for conflict in select value from jsonb_array_elements(p_answer->'conflicts') loop
    if jsonb_typeof(conflict->'evidenceIndexes')<>'array' or jsonb_array_length(conflict->'evidenceIndexes')<2
      or exists(select 1 from jsonb_array_elements_text(conflict->'evidenceIndexes') value where value::integer<0 or value::integer>=source_count) then raise exception 'Conflict citation is invalid' using errcode='23514'; end if;
  end loop;
  insert into public.digital_self_answer_sessions(user_id,question,answer) values(auth.uid(),btrim(p_question),p_answer) returning id into created_id;
  for source in select value from jsonb_array_elements(p_sources) loop
    if not (source ?& array['type','id']) or (source-array['type','id'])<>'{}'::jsonb then raise exception 'Answer source shape is invalid' using errcode='23514'; end if;
    select details.source_label,details.source_happened_at into source_label,source_time from public.digital_self_answer_source_details(auth.uid(),source->>'type',(source->>'id')::uuid) details;
    if source_label is null then raise exception 'Answer source ownership validation failed' using errcode='42501'; end if;
    insert into public.digital_self_answer_sources(session_id,source_type,source_id,source_label,source_happened_at) values(created_id,source->>'type',(source->>'id')::uuid,source_label,source_time);
  end loop;
  return created_id;
end; $$;
grant execute on function public.save_digital_self_answer(text,jsonb,jsonb) to authenticated;

create function public.mark_digital_self_answer_source_unavailable()
returns trigger language plpgsql security definer set search_path=''
as $$ begin update public.digital_self_answer_sources set available=false where source_type=tg_argv[0] and source_id=old.id; return old; end; $$;
create trigger records_mark_answer_source_unavailable before delete on public.records for each row execute function public.mark_digital_self_answer_source_unavailable('record');
create trigger profile_items_mark_answer_source_unavailable before delete on public.profile_items for each row execute function public.mark_digital_self_answer_source_unavailable('profile_item');
create trigger belief_versions_mark_answer_source_unavailable before delete on public.belief_versions for each row execute function public.mark_digital_self_answer_source_unavailable('belief_version');
create trigger life_relations_mark_answer_source_unavailable before delete on public.life_relations for each row execute function public.mark_digital_self_answer_source_unavailable('life_relation');
create trigger profile_snapshots_mark_answer_source_unavailable before delete on public.profile_snapshots for each row execute function public.mark_digital_self_answer_source_unavailable('profile_snapshot');
create trigger paths_mark_answer_source_unavailable before delete on public.paths for each row execute function public.mark_digital_self_answer_source_unavailable('path');
