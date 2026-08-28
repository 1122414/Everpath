create table public.life_relations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  from_node_type text not null check (from_node_type in ('record','profile_item','belief_version','path','path_stage','progression_event')),
  from_node_id uuid not null,
  to_node_type text not null check (to_node_type in ('record','profile_item','belief_version','path','path_stage','progression_event')),
  to_node_id uuid not null,
  relation_type text not null check (relation_type in ('preceded','influenced','supported','challenged','revised')),
  statement text not null check (btrim(statement) <> '' and char_length(statement) <= 500),
  status text not null check (status in ('proposed','confirmed','rejected','corrected')),
  created_by text not null check (created_by in ('user','ai')),
  supersedes_relation_id uuid references public.life_relations (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_node_type <> to_node_type or from_node_id <> to_node_id)
);

create unique index life_relations_active_edge_idx on public.life_relations (
  user_id, from_node_type, from_node_id, to_node_type, to_node_id, relation_type
) where status in ('proposed','confirmed');
create index life_relations_user_time_idx on public.life_relations (user_id, created_at desc);

create table public.life_relation_evidence (
  id uuid primary key default gen_random_uuid(),
  relation_id uuid not null references public.life_relations (id) on delete cascade,
  node_type text not null check (node_type in ('record','profile_item','belief_version','path','path_stage','progression_event')),
  node_id uuid not null,
  source_label text not null check (btrim(source_label) <> '' and char_length(source_label) <= 160),
  source_happened_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (relation_id, node_type, node_id)
);

create table public.life_relation_reviews (
  id uuid primary key default gen_random_uuid(),
  relation_id uuid not null references public.life_relations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  decision text not null check (decision in ('confirm','reject','correct')),
  original_relation_type text not null,
  original_statement text not null,
  corrected_relation_type text,
  corrected_statement text,
  created_at timestamptz not null default now(),
  check (
    (decision = 'correct' and corrected_relation_type is not null and corrected_statement is not null)
    or (decision in ('confirm','reject') and corrected_relation_type is null and corrected_statement is null)
  )
);

create trigger life_relations_set_updated_at before update on public.life_relations
for each row execute function public.set_updated_at();

alter table public.life_relations enable row level security;
alter table public.life_relation_evidence enable row level security;
alter table public.life_relation_reviews enable row level security;
create policy "life_relations_select_own" on public.life_relations for select to authenticated using (user_id=(select auth.uid()));
create policy "life_relation_evidence_select_own" on public.life_relation_evidence for select to authenticated using (exists(select 1 from public.life_relations where id=life_relation_evidence.relation_id and user_id=(select auth.uid())));
create policy "life_relation_reviews_select_own" on public.life_relation_reviews for select to authenticated using (user_id=(select auth.uid()));
grant select on table public.life_relations, public.life_relation_evidence, public.life_relation_reviews to anon, authenticated;

create function public.life_relation_node_details(p_user_id uuid,p_node_type text,p_node_id uuid)
returns table(source_label text,source_happened_at timestamptz)
language plpgsql security definer set search_path=''
as $$
begin
  if p_node_type='record' then
    return query select left(content,160),happened_at from public.records where id=p_node_id and user_id=p_user_id;
  elsif p_node_type='profile_item' then
    return query select left(statement,160),effective_from from public.profile_items where id=p_node_id and user_id=p_user_id;
  elsif p_node_type='belief_version' then
    return query select left(content,160),effective_from from public.belief_versions where id=p_node_id and user_id=p_user_id;
  elsif p_node_type='path' then
    return query select left(title,160),updated_at from public.paths where id=p_node_id and user_id=p_user_id;
  elsif p_node_type='path_stage' then
    return query select left(stage.title,160),stage.updated_at from public.path_stages stage join public.paths path on path.id=stage.path_id where stage.id=p_node_id and path.user_id=p_user_id;
  elsif p_node_type='progression_event' then
    return query select left(reason,160),happened_at from public.progression_events where id=p_node_id and user_id=p_user_id;
  else
    raise exception 'Unsupported Life Relation node type' using errcode='23514';
  end if;
end; $$;
revoke all on function public.life_relation_node_details(uuid,text,uuid) from public,anon,authenticated;

create function public.insert_life_relation_evidence(p_relation_id uuid,p_user_id uuid,p_node_type text,p_node_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare resolved_label text; resolved_time timestamptz;
begin
  if not exists(select 1 from public.life_relations where id=p_relation_id and user_id=p_user_id) then
    raise exception 'Life Relation ownership validation failed' using errcode='42501';
  end if;
  select details.source_label,details.source_happened_at into resolved_label,resolved_time
  from public.life_relation_node_details(p_user_id,p_node_type,p_node_id) details;
  if resolved_label is null or resolved_time is null then
    raise exception 'Life Relation node ownership validation failed' using errcode='42501';
  end if;
  insert into public.life_relation_evidence(relation_id,node_type,node_id,source_label,source_happened_at)
  values(p_relation_id,p_node_type,p_node_id,resolved_label,resolved_time);
end; $$;
revoke all on function public.insert_life_relation_evidence(uuid,uuid,text,uuid) from public,anon,authenticated;

create function public.create_life_relation(
  p_from_node_type text,p_from_node_id uuid,p_to_node_type text,p_to_node_id uuid,
  p_relation_type text,p_statement text,p_evidence jsonb,p_created_by text default 'user'
) returns uuid language plpgsql security definer set search_path=''
as $$
declare created_id uuid; evidence_node jsonb; endpoint_label text; endpoint_time timestamptz;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_from_node_type not in ('record','profile_item','belief_version','path','path_stage','progression_event')
    or p_to_node_type not in ('record','profile_item','belief_version','path','path_stage','progression_event')
    or p_relation_type not in ('preceded','influenced','supported','challenged','revised')
    or p_created_by not in ('user','ai') then
    raise exception 'Invalid Life Relation type' using errcode='23514';
  end if;
  if p_from_node_type=p_to_node_type and p_from_node_id=p_to_node_id then raise exception 'Self relation is invalid' using errcode='23514'; end if;
  if p_statement is null or btrim(p_statement)='' or char_length(btrim(p_statement))>500 then raise exception 'Life Relation statement is invalid' using errcode='23514'; end if;
  if jsonb_typeof(p_evidence)<>'array' or jsonb_array_length(p_evidence)>5 or (p_created_by='ai' and jsonb_array_length(p_evidence)<1) then raise exception 'Life Relation evidence is invalid' using errcode='23514'; end if;
  select source_label,source_happened_at into endpoint_label,endpoint_time from public.life_relation_node_details(auth.uid(),p_from_node_type,p_from_node_id);
  if endpoint_label is null then raise exception 'Life Relation endpoint ownership validation failed' using errcode='42501'; end if;
  select source_label,source_happened_at into endpoint_label,endpoint_time from public.life_relation_node_details(auth.uid(),p_to_node_type,p_to_node_id);
  if endpoint_label is null then raise exception 'Life Relation endpoint ownership validation failed' using errcode='42501'; end if;
  insert into public.life_relations(user_id,from_node_type,from_node_id,to_node_type,to_node_id,relation_type,statement,status,created_by)
  values(auth.uid(),p_from_node_type,p_from_node_id,p_to_node_type,p_to_node_id,p_relation_type,btrim(p_statement),case when p_created_by='ai' then 'proposed' else 'confirmed' end,p_created_by)
  returning id into created_id;
  for evidence_node in select value from jsonb_array_elements(p_evidence) loop
    if not (evidence_node ?& array['type','id']) or (evidence_node-array['type','id'])<>'{}'::jsonb then raise exception 'Life Relation evidence shape is invalid' using errcode='23514'; end if;
    perform public.insert_life_relation_evidence(created_id,auth.uid(),evidence_node->>'type',(evidence_node->>'id')::uuid);
  end loop;
  return created_id;
end; $$;
grant execute on function public.create_life_relation(text,uuid,text,uuid,text,text,jsonb,text) to authenticated;

create function public.create_life_relations(p_candidates jsonb)
returns uuid[] language plpgsql security definer set search_path=''
as $$
declare candidate jsonb; created_ids uuid[]:=array[]::uuid[]; created_id uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if jsonb_typeof(p_candidates)<>'array' or jsonb_array_length(p_candidates)>5 then raise exception 'Life Relation batch is invalid' using errcode='23514'; end if;
  for candidate in select value from jsonb_array_elements(p_candidates) loop
    if not (candidate ?& array['fromType','fromId','toType','toId','relationType','statement','evidence'])
      or (candidate-array['fromType','fromId','toType','toId','relationType','statement','evidence'])<>'{}'::jsonb then raise exception 'Life Relation candidate shape is invalid' using errcode='23514'; end if;
    created_id:=public.create_life_relation(candidate->>'fromType',(candidate->>'fromId')::uuid,candidate->>'toType',(candidate->>'toId')::uuid,candidate->>'relationType',candidate->>'statement',candidate->'evidence','ai');
    created_ids:=array_append(created_ids,created_id);
  end loop;
  return created_ids;
end; $$;
grant execute on function public.create_life_relations(jsonb) to authenticated;

create function public.review_life_relation(
  p_relation_id uuid,p_decision text,p_corrected_relation_type text,p_corrected_statement text,p_expected_updated_at timestamptz
) returns uuid language plpgsql security definer set search_path=''
as $$
declare owned public.life_relations%rowtype; replacement_id uuid; evidence_row record;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into owned from public.life_relations where id=p_relation_id and user_id=auth.uid() for update;
  if owned.id is null then raise exception 'Life Relation not found' using errcode='42501'; end if;
  if owned.status<>'proposed' then raise exception 'Only proposed relations can be reviewed' using errcode='23514'; end if;
  if owned.updated_at<>p_expected_updated_at then raise exception 'Life Relation changed before review' using errcode='40001'; end if;
  if p_decision not in ('confirm','reject','correct') then raise exception 'Invalid Life Relation decision' using errcode='23514'; end if;
  if p_decision='correct' and (p_corrected_relation_type not in ('preceded','influenced','supported','challenged','revised') or p_corrected_statement is null or btrim(p_corrected_statement)='') then raise exception 'Invalid corrected relation' using errcode='23514'; end if;
  insert into public.life_relation_reviews(relation_id,user_id,decision,original_relation_type,original_statement,corrected_relation_type,corrected_statement)
  values(owned.id,auth.uid(),p_decision,owned.relation_type,owned.statement,case when p_decision='correct' then p_corrected_relation_type end,case when p_decision='correct' then btrim(p_corrected_statement) end);
  if p_decision='confirm' then update public.life_relations set status='confirmed' where id=owned.id; return owned.id;
  elsif p_decision='reject' then update public.life_relations set status='rejected' where id=owned.id; return owned.id;
  else
    update public.life_relations set status='corrected' where id=owned.id;
    insert into public.life_relations(user_id,from_node_type,from_node_id,to_node_type,to_node_id,relation_type,statement,status,created_by,supersedes_relation_id)
    values(auth.uid(),owned.from_node_type,owned.from_node_id,owned.to_node_type,owned.to_node_id,p_corrected_relation_type,btrim(p_corrected_statement),'confirmed','user',owned.id)
    returning id into replacement_id;
    for evidence_row in select node_type,node_id from public.life_relation_evidence where relation_id=owned.id loop
      perform public.insert_life_relation_evidence(replacement_id,auth.uid(),evidence_row.node_type,evidence_row.node_id);
    end loop;
    return replacement_id;
  end if;
end; $$;
grant execute on function public.review_life_relation(uuid,text,text,text,timestamptz) to authenticated;

create function public.list_life_relations()
returns table(
  id uuid, from_node_type text, from_node_id uuid, from_label text,
  from_happened_at timestamptz, to_node_type text, to_node_id uuid,
  to_label text, to_happened_at timestamptz, relation_type text,
  statement text, status text, updated_at timestamptz, evidence jsonb
)
language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  return query
  select relation.id,relation.from_node_type,relation.from_node_id,from_details.source_label,
    from_details.source_happened_at,relation.to_node_type,relation.to_node_id,to_details.source_label,
    to_details.source_happened_at,relation.relation_type,relation.statement,relation.status,
    relation.updated_at,coalesce((
      select jsonb_agg(jsonb_build_object('type',item.node_type,'id',item.node_id,'label',item.source_label,'happenedAt',item.source_happened_at) order by item.source_happened_at,item.id)
      from public.life_relation_evidence item where item.relation_id=relation.id
    ),'[]'::jsonb)
  from public.life_relations relation
  cross join lateral public.life_relation_node_details(auth.uid(),relation.from_node_type,relation.from_node_id) from_details
  cross join lateral public.life_relation_node_details(auth.uid(),relation.to_node_type,relation.to_node_id) to_details
  where relation.user_id=auth.uid()
  order by relation.created_at desc,relation.id;
end; $$;
grant execute on function public.list_life_relations() to authenticated;
