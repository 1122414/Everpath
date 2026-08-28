create function public.is_valid_world_rules(value jsonb) returns boolean language sql immutable set search_path='' as $$
  select jsonb_typeof(value)='object'
    and (select count(*) from jsonb_object_keys(value))=7
    and value ?& array['society','technology','supernatural','resources','mortality','education','prohibition']
    and value->>'society' in ('guild','feudal','networked','communal')
    and value->>'technology' in ('low','industrial','digital','advanced')
    and value->>'supernatural' in ('none','rare','systematic')
    and value->>'resources' in ('scarce','balanced','abundant')
    and value->>'mortality' in ('permanent','recoverable')
    and value->>'education' in ('apprenticeship','academy','open-network')
    and char_length(btrim(value->>'prohibition')) between 1 and 160
    and value->>'prohibition' !~* '(ignore[[:space:]]+(all[[:space:]]+)?previous|system[[:space:]]*prompt|reveal|token|secret|password|api[_ -]?key|https?://|<[^>]+>|绕过|泄露|密钥|口令|系统指令)'
    and not (value->>'supernatural'='systematic' and value->>'prohibition' ~ '禁止一切(魔法|超自然)')
    and not (value->>'technology'='advanced' and value->>'education'='apprenticeship')
    and not (value->>'mortality'='recoverable' and value->>'prohibition' ~ '禁止.*(复活|恢复)');
$$;

create function public.is_valid_worldline_state(p_value jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare item jsonb;
begin
  if jsonb_typeof(p_value)<>'object' or (select count(*) from jsonb_object_keys(p_value))<>8
    or not p_value ?& array['turn','worldTime','identity','abilities','limitations','relationships','assets','majorChoices']
    or jsonb_typeof(p_value->'turn')<>'number' or (p_value->>'turn')::integer not between 0 and 40
    or char_length(btrim(p_value->>'worldTime')) not between 1 and 80
    or char_length(btrim(p_value->>'identity')) not between 1 and 160
    or jsonb_typeof(p_value->'abilities')<>'array' or jsonb_array_length(p_value->'abilities')>8
    or jsonb_typeof(p_value->'limitations')<>'array' or jsonb_array_length(p_value->'limitations')>8
    or jsonb_typeof(p_value->'relationships')<>'array' or jsonb_array_length(p_value->'relationships')>12
    or jsonb_typeof(p_value->'assets')<>'array' or jsonb_array_length(p_value->'assets')>12
    or jsonb_typeof(p_value->'majorChoices')<>'array' or jsonb_array_length(p_value->'majorChoices')>40 then return false; end if;
  for item in select element from jsonb_array_elements((p_value->'abilities')||(p_value->'limitations')||(p_value->'assets')||(p_value->'majorChoices')) as elements(element) loop
    if jsonb_typeof(item)<>'string' or char_length(btrim(item#>>'{}')) not between 1 and 240 then return false; end if;
  end loop;
  for item in select element from jsonb_array_elements(p_value->'relationships') as elements(element) loop
    if jsonb_typeof(item)<>'object' or (select count(*) from jsonb_object_keys(item))<>2
      or not item ?& array['name','status'] or char_length(btrim(item->>'name')) not between 1 and 120
      or item->>'status' not in ('new','trusted','strained') then return false; end if;
  end loop;
  return true;
exception when others then return false;
end;
$$;

create function public.is_valid_worldline_options(p_value jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare item jsonb;
begin
  if jsonb_typeof(p_value)<>'array' or jsonb_array_length(p_value) not between 2 and 3 then return false; end if;
  for item in select element from jsonb_array_elements(p_value) as elements(element) loop
    if jsonb_typeof(item)<>'object' or (select count(*) from jsonb_object_keys(item))<>4
      or not item ?& array['id','label','description','risk']
      or coalesce(item->>'id','') !~ '^[a-z][a-z0-9-]{1,39}$'
      or char_length(btrim(item->>'label')) not between 1 and 80
      or char_length(btrim(item->>'description')) not between 1 and 240
      or item->>'risk' not in ('steady','careful','bold') then return false; end if;
  end loop;
  return true;
end;
$$;

create table public.world_template_versions(
  id uuid primary key default gen_random_uuid(), template_key text not null, version integer not null check(version>0),
  name text not null check(char_length(btrim(name)) between 1 and 80), source text not null,
  rules jsonb not null check(public.is_valid_world_rules(rules)), created_at timestamptz not null default now(),
  unique(template_key,version)
);
insert into public.world_template_versions(template_key,version,name,source,rules) values
('magic',1,'魔法文明','Everpath 官方','{"society":"guild","technology":"low","supernatural":"systematic","resources":"scarce","mortality":"recoverable","education":"academy","prohibition":"魔法契约必须公开记录代价"}'),
('cyberpunk',1,'赛博都市','Everpath 官方','{"society":"networked","technology":"advanced","supernatural":"none","resources":"balanced","mortality":"permanent","education":"open-network","prohibition":"不得篡改他人的记忆归属"}'),
('medieval',1,'中世纪城邦','Everpath 官方','{"society":"feudal","technology":"low","supernatural":"none","resources":"scarce","mortality":"permanent","education":"apprenticeship","prohibition":"离开城邦必须获得通行凭证"}');

create table public.custom_world_rule_sets(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check(char_length(btrim(name)) between 1 and 80), version integer not null default 1 check(version>0),
  rules jsonb not null check(public.is_valid_world_rules(rules)), created_at timestamptz not null default now(),
  unique(user_id,name,version)
);
create table public.worldlines(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  profile_snapshot_id uuid not null references public.profile_snapshots(id) on delete cascade,
  rule_ref_kind text not null check(rule_ref_kind in ('template','custom')),
  template_version_id uuid references public.world_template_versions(id) on delete restrict,
  custom_rule_set_id uuid references public.custom_world_rule_sets(id) on delete restrict,
  title text not null check(char_length(btrim(title)) between 1 and 80), rule_snapshot jsonb not null check(public.is_valid_world_rules(rule_snapshot)),
  created_at timestamptz not null default now(),
  check((rule_ref_kind='template' and template_version_id is not null and custom_rule_set_id is null) or (rule_ref_kind='custom' and custom_rule_set_id is not null and template_version_id is null))
);
create table public.worldline_mappings(
  id uuid primary key default gen_random_uuid(), worldline_id uuid not null references public.worldlines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, source_profile_item_id uuid not null,
  source_statement text not null check(char_length(btrim(source_statement)) between 1 and 500), source_category text not null,
  kind text not null check(kind in ('strength','limitation')), world_attribute text not null check(char_length(btrim(world_attribute)) between 1 and 240),
  rationale text not null check(char_length(btrim(rationale)) between 1 and 500), uncertainty text not null check(uncertainty in ('low','noticeable')),
  status text not null check(status in ('confirmed','rejected')), created_at timestamptz not null default now()
);
create table public.worldline_branches(
  id uuid primary key default gen_random_uuid(), worldline_id uuid not null references public.worldlines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, parent_branch_id uuid references public.worldline_branches(id) on delete set null,
  label text not null check(char_length(btrim(label)) between 1 and 80), current_sequence integer not null default 0 check(current_sequence between 0 and 40),
  current_state jsonb not null check(public.is_valid_worldline_state(current_state)), created_at timestamptz not null default now()
);
create table public.worldline_events(
  id uuid primary key default gen_random_uuid(), worldline_id uuid not null references public.worldlines(id) on delete cascade,
  branch_id uuid not null references public.worldline_branches(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  sequence_number integer not null check(sequence_number between 0 and 40), option_id text not null,
  narrative text not null check(char_length(btrim(narrative)) between 1 and 1600), event_summary text not null check(char_length(btrim(event_summary)) between 1 and 300),
  previous_state jsonb not null check(public.is_valid_worldline_state(previous_state)), result_state jsonb not null check(public.is_valid_worldline_state(result_state)),
  next_options jsonb not null check(public.is_valid_worldline_options(next_options)), rule_rationale text not null check(char_length(btrim(rule_rationale)) between 1 and 500),
  created_at timestamptz not null default clock_timestamp(), unique(branch_id,sequence_number)
);
alter table public.worldline_branches add column forked_from_event_id uuid references public.worldline_events(id) on delete set null;
create index worldlines_user_created_idx on public.worldlines(user_id,created_at desc);
create index worldline_branches_worldline_idx on public.worldline_branches(worldline_id,created_at);
create index worldline_events_branch_sequence_idx on public.worldline_events(branch_id,sequence_number);

alter table public.world_template_versions enable row level security;
alter table public.custom_world_rule_sets enable row level security;
alter table public.worldlines enable row level security;
alter table public.worldline_mappings enable row level security;
alter table public.worldline_branches enable row level security;
alter table public.worldline_events enable row level security;
create policy template_catalog_read on public.world_template_versions for select to anon,authenticated using(true);
create policy custom_rules_read_own on public.custom_world_rule_sets for select to authenticated using(user_id=(select auth.uid()));
create policy worldlines_read_own on public.worldlines for select to authenticated using(user_id=(select auth.uid()));
create policy mappings_read_own on public.worldline_mappings for select to authenticated using(user_id=(select auth.uid()));
create policy branches_read_own on public.worldline_branches for select to authenticated using(user_id=(select auth.uid()));
create policy events_read_own on public.worldline_events for select to authenticated using(user_id=(select auth.uid()));
grant select on public.world_template_versions to anon,authenticated;
grant select on public.custom_world_rule_sets,public.worldlines,public.worldline_mappings,public.worldline_branches,public.worldline_events to authenticated;

create function public.create_custom_world_rules(p_name text,p_rules jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare created_id uuid; next_version integer;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if char_length(btrim(p_name)) not between 1 and 80 or not public.is_valid_world_rules(p_rules) then raise exception 'invalid world rules' using errcode='23514'; end if;
  select coalesce(max(version),0)+1 into next_version from public.custom_world_rule_sets where user_id=auth.uid() and name=btrim(p_name);
  insert into public.custom_world_rule_sets(user_id,name,version,rules) values(auth.uid(),btrim(p_name),next_version,p_rules) returning id into created_id;
  return created_id;
end; $$;

create function public.create_worldline(p_snapshot_id uuid,p_rule_kind text,p_rule_id uuid,p_title text,p_mappings jsonb,p_initial_state jsonb,p_initial_options jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare owned_snapshot public.profile_snapshots%rowtype; rule_value jsonb; created_id uuid; branch_id uuid; mapping jsonb; strengths integer:=0; limitations integer:=0;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into owned_snapshot from public.profile_snapshots where id=p_snapshot_id and user_id=auth.uid();
  if not found then raise exception 'snapshot not owned' using errcode='42501'; end if;
  if p_rule_kind='template' then select rules into rule_value from public.world_template_versions where id=p_rule_id;
  elsif p_rule_kind='custom' then select rules into rule_value from public.custom_world_rule_sets where id=p_rule_id and user_id=auth.uid();
  else raise exception 'invalid rule kind' using errcode='23514'; end if;
  if rule_value is null then raise exception 'rules not found' using errcode='42501'; end if;
  if jsonb_typeof(p_mappings)<>'array' or jsonb_array_length(p_mappings) not between 2 and 6 or not public.is_valid_worldline_state(p_initial_state) or not public.is_valid_worldline_options(p_initial_options) then raise exception 'invalid launch payload' using errcode='23514'; end if;
  for mapping in select value from jsonb_array_elements(p_mappings) loop
    if jsonb_typeof(mapping)<>'object' or not mapping ?& array['sourceProfileItemId','sourceStatement','sourceCategory','kind','worldAttribute','rationale','uncertainty','status']
      or mapping->>'kind' not in ('strength','limitation') or mapping->>'status' not in ('confirmed','rejected') or mapping->>'uncertainty' not in ('low','noticeable')
      or not exists(select 1 from jsonb_array_elements(owned_snapshot.snapshot->'items') item where item->>'id'=mapping->>'sourceProfileItemId') then raise exception 'invalid mapping source' using errcode='23514'; end if;
    if mapping->>'status'='confirmed' and mapping->>'kind'='strength' then strengths:=strengths+1; end if;
    if mapping->>'status'='confirmed' and mapping->>'kind'='limitation' then limitations:=limitations+1; end if;
  end loop;
  if strengths<1 or limitations<1 then raise exception 'strength and limitation required' using errcode='23514'; end if;
  insert into public.worldlines(user_id,profile_snapshot_id,rule_ref_kind,template_version_id,custom_rule_set_id,title,rule_snapshot)
  values(auth.uid(),p_snapshot_id,p_rule_kind,case when p_rule_kind='template' then p_rule_id end,case when p_rule_kind='custom' then p_rule_id end,btrim(p_title),rule_value) returning id into created_id;
  for mapping in select value from jsonb_array_elements(p_mappings) loop
    insert into public.worldline_mappings(worldline_id,user_id,source_profile_item_id,source_statement,source_category,kind,world_attribute,rationale,uncertainty,status)
    values(created_id,auth.uid(),(mapping->>'sourceProfileItemId')::uuid,mapping->>'sourceStatement',mapping->>'sourceCategory',mapping->>'kind',mapping->>'worldAttribute',mapping->>'rationale',mapping->>'uncertainty',mapping->>'status');
  end loop;
  insert into public.worldline_branches(worldline_id,user_id,label,current_state) values(created_id,auth.uid(),'原始世界线',p_initial_state) returning id into branch_id;
  insert into public.worldline_events(worldline_id,branch_id,user_id,sequence_number,option_id,narrative,event_summary,previous_state,result_state,next_options,rule_rationale)
  values(created_id,branch_id,auth.uid(),0,'start','世界线从已确认的真实映射开始。','世界线开启',p_initial_state,p_initial_state,p_initial_options,'固定规则与映射形成初始状态');
  return created_id;
end; $$;

create function public.commit_worldline_turn(p_branch_id uuid,p_expected_sequence integer,p_option_id text,p_narrative text,p_event_summary text,p_next_state jsonb,p_next_options jsonb,p_rationale text) returns uuid language plpgsql security definer set search_path='' as $$
declare owned_branch public.worldline_branches%rowtype; created_event uuid; current_options jsonb;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into owned_branch from public.worldline_branches where id=p_branch_id and user_id=auth.uid() for update;
  if not found then raise exception 'branch not owned' using errcode='42501'; end if;
  if owned_branch.current_sequence<>p_expected_sequence then raise exception 'stale branch' using errcode='40001'; end if;
  if owned_branch.current_sequence>=40 or not public.is_valid_worldline_state(p_next_state) or not public.is_valid_worldline_options(p_next_options) then raise exception 'invalid next state' using errcode='23514'; end if;
  if (p_next_state->>'turn')::integer<>(owned_branch.current_state->>'turn')::integer+1 then raise exception 'turn must advance once' using errcode='23514'; end if;
  select next_options into current_options from public.worldline_events where branch_id=p_branch_id and sequence_number=owned_branch.current_sequence;
  if not exists(select 1 from jsonb_array_elements(current_options) option where option->>'id'=p_option_id) then raise exception 'option not available' using errcode='23514'; end if;
  insert into public.worldline_events(worldline_id,branch_id,user_id,sequence_number,option_id,narrative,event_summary,previous_state,result_state,next_options,rule_rationale)
  values(owned_branch.worldline_id,owned_branch.id,auth.uid(),owned_branch.current_sequence+1,p_option_id,btrim(p_narrative),btrim(p_event_summary),owned_branch.current_state,p_next_state,p_next_options,btrim(p_rationale)) returning id into created_event;
  update public.worldline_branches set current_sequence=current_sequence+1,current_state=p_next_state where id=owned_branch.id;
  return created_event;
end; $$;

create function public.fork_worldline_branch(p_event_id uuid,p_label text) returns uuid language plpgsql security definer set search_path='' as $$
declare source_event public.worldline_events%rowtype; created_branch uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into source_event from public.worldline_events where id=p_event_id and user_id=auth.uid();
  if not found then raise exception 'event not owned' using errcode='42501'; end if;
  if (select count(*) from public.worldline_branches where worldline_id=source_event.worldline_id)>=8 then raise exception 'branch limit reached' using errcode='23514'; end if;
  insert into public.worldline_branches(worldline_id,user_id,parent_branch_id,forked_from_event_id,label,current_state)
  values(source_event.worldline_id,auth.uid(),source_event.branch_id,source_event.id,btrim(p_label),source_event.result_state) returning id into created_branch;
  insert into public.worldline_events(worldline_id,branch_id,user_id,sequence_number,option_id,narrative,event_summary,previous_state,result_state,next_options,rule_rationale)
  values(source_event.worldline_id,created_branch,auth.uid(),0,'fork','从关键节点建立独立分支。','建立分支',source_event.result_state,source_event.result_state,source_event.next_options,'分支复制选定节点状态，不修改父分支');
  return created_branch;
end; $$;

create function public.delete_worldline(p_worldline_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  delete from public.worldlines where id=p_worldline_id and user_id=auth.uid();
  if not found then raise exception 'worldline not owned' using errcode='42501'; end if;
end; $$;

grant execute on function public.create_custom_world_rules(text,jsonb) to authenticated;
grant execute on function public.create_worldline(uuid,text,uuid,text,jsonb,jsonb,jsonb) to authenticated;
grant execute on function public.commit_worldline_turn(uuid,integer,text,text,text,jsonb,jsonb,text) to authenticated;
grant execute on function public.fork_worldline_branch(uuid,text) to authenticated;
grant execute on function public.delete_worldline(uuid) to authenticated;
