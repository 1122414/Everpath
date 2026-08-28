create function public.is_safe_platform_text(value text, maximum integer)
returns boolean language sql immutable set search_path='' as $$
  select value is not null and char_length(btrim(value)) between 1 and maximum
    and value !~* '(<[^>]+>|ignore[[:space:]]+(all[[:space:]]+)?previous|system[[:space:]]*prompt|reveal|api[_ -]?key|token|secret|password|绕过|泄露|密钥|口令|系统指令)'
$$;

create function public.is_valid_library_stages(value jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare stage jsonb; action jsonb; position integer;
begin
  if jsonb_typeof(value)<>'array' or jsonb_array_length(value) not between 3 and 8 then return false; end if;
  for stage,position in select item,ordinality::integer from jsonb_array_elements(value) with ordinality as entries(item,ordinality) loop
    if jsonb_typeof(stage)<>'object' or (stage-array['order','title','description','completionCriteria','practiceActions'])<>'{}'::jsonb
      or jsonb_typeof(stage->'order')<>'number' or (stage->>'order')::integer<>position
      or not public.is_safe_platform_text(stage->>'title',120) or not public.is_safe_platform_text(stage->>'description',500)
      or not public.is_safe_platform_text(stage->>'completionCriteria',500) or jsonb_typeof(stage->'practiceActions')<>'array'
      or jsonb_array_length(stage->'practiceActions') not between 1 and 8 then return false; end if;
    for action in select item from jsonb_array_elements(stage->'practiceActions') as actions(item) loop
      if jsonb_typeof(action)<>'string' or not public.is_safe_platform_text(action#>>'{}',240) then return false; end if;
    end loop;
  end loop;
  return (select count(distinct lower(btrim(item->>'title')))=jsonb_array_length(value) from jsonb_array_elements(value) as entries(item));
exception when others then return false;
end $$;

create function public.is_valid_library_content(value jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare item jsonb; field text;
begin
  if jsonb_typeof(value)<>'object' or (value-array['title','type','goal','targetAudience','stages','progressionReferences','recommendedResources','commonStalls','applicableConditions','unsuitableConditions','updateCommitment'])<>'{}'::jsonb
    or not public.is_safe_platform_text(value->>'title',120) or (value->>'type') not in ('skill','cultivation','career','body','creation','exploration')
    or not public.is_safe_platform_text(value->>'goal',500) or not public.is_safe_platform_text(value->>'targetAudience',400)
    or not public.is_valid_library_stages(value->'stages') or not public.is_safe_platform_text(value->>'updateCommitment',300) then return false; end if;
  foreach field in array array['progressionReferences','commonStalls','applicableConditions','unsuitableConditions'] loop
    if jsonb_typeof(value->field)<>'array' or jsonb_array_length(value->field) not between 1 and 8 then return false; end if;
    for item in select entry from jsonb_array_elements(value->field) as items(entry) loop
      if jsonb_typeof(item)<>'string' or not public.is_safe_platform_text(item#>>'{}',300) then return false; end if;
    end loop;
  end loop;
  if jsonb_typeof(value->'recommendedResources')<>'array' or jsonb_array_length(value->'recommendedResources') not between 1 and 12 then return false; end if;
  for item in select entry from jsonb_array_elements(value->'recommendedResources') as resources(entry) loop
    if jsonb_typeof(item)<>'object' or (item-array['title','url'])<>'{}'::jsonb or not public.is_safe_platform_text(item->>'title',160)
      or (item ? 'url' and ((item->>'url') !~ '^https://' or char_length(item->>'url')>500)) then return false; end if;
  end loop;
  return true;
exception when others then return false;
end $$;

create table public.library_path_versions(
  id uuid primary key default gen_random_uuid(), path_key text not null check(path_key~'^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  version integer not null check(version>0), source_type text not null check(source_type in('official','professional','community')),
  creator_user_id uuid references auth.users(id) on delete set null, creator_name text not null check(public.is_safe_platform_text(creator_name,120)),
  title text not null check(public.is_safe_platform_text(title,120)), type text not null check(type in('skill','cultivation','career','body','creation','exploration')),
  goal text not null check(public.is_safe_platform_text(goal,500)), target_audience text not null check(public.is_safe_platform_text(target_audience,400)),
  stages jsonb not null check(public.is_valid_library_stages(stages)), progression_references text[] not null check(cardinality(progression_references) between 1 and 8),
  recommended_resources jsonb not null, common_stalls text[] not null check(cardinality(common_stalls) between 1 and 8),
  applicable_conditions text[] not null check(cardinality(applicable_conditions) between 1 and 8), unsuitable_conditions text[] not null check(cardinality(unsuitable_conditions) between 1 and 8),
  update_commitment text not null check(public.is_safe_platform_text(update_commitment,300)), status text not null check(status in('draft','published')),
  published_at timestamptz, created_at timestamptz not null default now(), unique(path_key,version),
  check((status='published' and published_at is not null) or (status='draft' and published_at is null))
);
alter table public.paths add column source_library_version_id uuid references public.library_path_versions(id) on delete set null,
  add column source_creator_label text, add column source_library_version integer, add column personalization_focus text;

create table public.library_path_derivations(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  path_id uuid not null unique references public.paths(id) on delete cascade, library_version_id uuid not null references public.library_path_versions(id) on delete restrict,
  personalization_focus text, created_at timestamptz not null default now()
);
create table public.marketplace_listings(
  id uuid primary key default gen_random_uuid(), library_version_id uuid not null unique references public.library_path_versions(id) on delete restrict,
  pricing text not null check(pricing in('free','paid_unavailable')), price_label text not null check(public.is_safe_platform_text(price_label,80)),
  update_commitment text not null check(public.is_safe_platform_text(update_commitment,300)), status text not null check(status in('active','withdrawn')),
  created_at timestamptz not null default now()
);
create table public.marketplace_ratings(
  id uuid primary key default gen_random_uuid(), listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, rating integer not null check(rating between 1 and 5), review text not null default '' check(char_length(review)<=500),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(listing_id,user_id)
);

create table public.extension_definitions(
  id uuid primary key, key text not null unique, name text not null, source_label text not null, trigger_mode text not null check(trigger_mode='manual'),
  allowed_record_types text[] not null, description text not null, enabled boolean not null default true
);
create table public.extension_grants(
  id uuid primary key default gen_random_uuid(), extension_id uuid not null references public.extension_definitions(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade, allowed_record_types text[] not null check(cardinality(allowed_record_types) between 1 and 3),
  allowed_path_ids uuid[] not null check(cardinality(allowed_path_ids) between 1 and 12), status text not null check(status in('active','revoked')),
  created_at timestamptz not null default now(), revoked_at timestamptz, last_activity_at timestamptz, unique(user_id,extension_id)
);
create table public.external_activities(
  id uuid primary key default gen_random_uuid(), extension_id uuid not null references public.extension_definitions(id) on delete restrict,
  grant_id uuid not null references public.extension_grants(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  external_id text not null check(char_length(external_id) between 1 and 160), title text not null check(public.is_safe_platform_text(title,240)),
  summary text not null default '' check(char_length(summary)<=1000), occurred_at timestamptz not null, source_url text not null check(source_url~'^https://' and char_length(source_url)<=500),
  status text not null check(status in('pending','confirmed','ignored','provider_deleted')), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,extension_id,external_id)
);
create table public.trace_proposals(
  id uuid primary key default gen_random_uuid(), activity_id uuid not null unique references public.external_activities(id) on delete cascade,
  grant_id uuid not null references public.extension_grants(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  suggested_type text not null check(suggested_type in('trace','milestone','belief','correction','achievement')), content text not null check(public.is_safe_platform_text(content,1200)),
  target_path_ids uuid[] not null check(cardinality(target_path_ids) between 1 and 12), rationale text not null check(public.is_safe_platform_text(rationale,300)),
  status text not null check(status in('proposed','confirmed','ignored','unavailable')), confirmed_record_id uuid references public.records(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.records add column source_kind text not null default 'manual' check(source_kind in('manual','extension')),
  add column source_provider text, add column source_external_id text,
  add check((source_kind='manual' and source_provider is null and source_external_id is null) or (source_kind='extension' and source_provider is not null and source_external_id is not null));

create table public.companion_definitions(
  id uuid primary key, key text not null unique, name text not null, supported_data_types text[] not null,
  description text not null, safety_notice text not null, enabled boolean not null default true
);
create table public.companion_grants(
  id uuid primary key default gen_random_uuid(), companion_id uuid not null references public.companion_definitions(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade, data_types text[] not null check(cardinality(data_types) between 1 and 2),
  allowed_path_ids uuid[] not null check(cardinality(allowed_path_ids) between 1 and 8), status text not null check(status in('active','revoked')),
  created_at timestamptz not null default now(), revoked_at timestamptz, last_accessed_at timestamptz, unique(user_id,companion_id)
);
create table public.companion_suggestions(
  id uuid primary key default gen_random_uuid(), grant_id uuid not null references public.companion_grants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, suggestion text not null check(public.is_safe_platform_text(suggestion,1200)),
  sources jsonb not null check(jsonb_typeof(sources)='array'), created_at timestamptz not null default now()
);
create table public.platform_audit_events(
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  subject_kind text not null check(subject_kind in('library','path','extension','proposal','companion','rating')),
  subject_id uuid, action text not null check(char_length(action) between 1 and 80), metadata jsonb not null default '{}' check(jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default now()
);

create index library_path_versions_catalog_idx on public.library_path_versions(status,source_type,path_key,version desc);
create index platform_audit_user_created_idx on public.platform_audit_events(user_id,created_at desc);
create index trace_proposals_user_status_idx on public.trace_proposals(user_id,status,created_at desc);
create index companion_suggestions_user_created_idx on public.companion_suggestions(user_id,created_at desc);

insert into public.library_path_versions(id,path_key,version,source_type,creator_name,title,type,goal,target_audience,stages,progression_references,recommended_resources,common_stalls,applicable_conditions,unsuitable_conditions,update_commitment,status,published_at) values
('21000000-0000-4000-8000-000000000001','deep-reading',1,'official','Everpath 官方','深度阅读与表达','skill','形成阅读、复述与应用闭环','希望把阅读转化为真实理解与输出的人','[{"order":1,"title":"建立阅读问题","description":"为本次阅读写下一个真实问题","completionCriteria":"保存问题与选书理由","practiceActions":["写下一个问题"]},{"order":2,"title":"完成主动复述","description":"用自己的话复述核心内容","completionCriteria":"留下至少一份复述记录","practiceActions":["完成一次复述"]},{"order":3,"title":"迁移到真实行动","description":"把一个观点用于当前 Path","completionCriteria":"记录一次应用与结果","practiceActions":["完成一次应用"]}]','{"问题、复述和应用证据"}','[{"title":"Everpath 阅读证据指南","url":"https://example.com/everpath-reading"}]','{"只收藏不阅读","摘录代替理解"}','{"愿意留下复述与应用证据"}','{"只需要考试押题","需要医疗诊断"}','每半年复核公开资源与阶段说明','published',now()),
('21000000-0000-4000-8000-000000000002','open-source-contribution',1,'official','Everpath 官方','开源贡献起步','career','完成一次可审阅的开源贡献','有基础开发能力并希望学习协作流程的人','[{"order":1,"title":"选择可验证问题","description":"阅读项目说明并选择范围清楚的问题","completionCriteria":"记录问题、边界和验收方式","practiceActions":["阅读贡献指南"]},{"order":2,"title":"提交最小修改","description":"实现并验证一个聚焦修改","completionCriteria":"测试与变更说明完整","practiceActions":["完成最小修改"]},{"order":3,"title":"回应审阅","description":"根据反馈解释或调整修改","completionCriteria":"保留审阅与复盘记录","practiceActions":["完成一次复盘"]}]','{"提交、测试和审阅证据"}','[{"title":"GitHub 开源指南","url":"https://opensource.guide/how-to-contribute/"}]','{"一次修改范围过大","忽略项目约定"}','{"能安全运行目标项目"}','{"需要超出项目授权范围"}','每半年复核公共协作实践','published',now()),
('21000000-0000-4000-8000-000000000003','professional-writing-system',1,'professional','林岚写作工作室','专业写作系统','creation','建立从选题到发布的写作系统','已经持续写作并需要专业编辑结构的人','[{"order":1,"title":"建立选题池","description":"按读者问题整理选题","completionCriteria":"形成十个可解释选题","practiceActions":["整理选题"]},{"order":2,"title":"完成结构稿","description":"为一篇文章完成论证结构","completionCriteria":"结构经自检可读","practiceActions":["完成结构稿"]},{"order":3,"title":"编辑并发布","description":"完成事实核对和编辑","completionCriteria":"发布并保留复盘","practiceActions":["完成编辑复盘"]}]','{"选题、结构稿与发布证据"}','[{"title":"公开编辑检查单","url":"https://example.com/editing"}]','{"过早润色","来源不完整"}','{"已有稳定写作时间"}','{"需要代写或保证传播结果"}','每季度更新公开编辑检查单','published',now());
insert into public.marketplace_listings(id,library_version_id,pricing,price_label,update_commitment,status) values
('21100000-0000-4000-8000-000000000001','21000000-0000-4000-8000-000000000001','free','免费','每半年复核','active'),
('21100000-0000-4000-8000-000000000002','21000000-0000-4000-8000-000000000003','paid_unavailable','付费 · 暂未开放购买','每季度维护','active');
insert into public.extension_definitions(id,key,name,source_label,trigger_mode,allowed_record_types,description) values
('21200000-0000-4000-8000-000000000001','github-activity-manual','GitHub 活动手动试点','GitHub · 手动导入','manual','{trace,milestone,belief}','不接收令牌，只把一项公开活动转换为待确认建议。');
insert into public.companion_definitions(id,key,name,supported_data_types,description,safety_notice) values
('21300000-0000-4000-8000-000000000001','programming-mentor','编程导师','{path,records}','只基于获批 Path 与关联记录给出下一步建议。','建议不能自动进境或执行外部操作。'),
('21300000-0000-4000-8000-000000000002','writing-mentor','写作导师','{path,records}','只基于获批写作 Path 与关联记录给出建议。','建议不能替代事实核对或专业诊断。');

alter table public.library_path_versions enable row level security;
alter table public.library_path_derivations enable row level security;
alter table public.marketplace_listings enable row level security;
alter table public.marketplace_ratings enable row level security;
alter table public.extension_definitions enable row level security;
alter table public.extension_grants enable row level security;
alter table public.external_activities enable row level security;
alter table public.trace_proposals enable row level security;
alter table public.companion_definitions enable row level security;
alter table public.companion_grants enable row level security;
alter table public.companion_suggestions enable row level security;
alter table public.platform_audit_events enable row level security;
create policy library_catalog_read on public.library_path_versions for select to anon,authenticated using(status='published' or creator_user_id=(select auth.uid()));
create policy derivations_read_own on public.library_path_derivations for select to authenticated using(user_id=(select auth.uid()));
create policy listings_read_active on public.marketplace_listings for select to anon,authenticated using(status='active');
create policy ratings_read_own on public.marketplace_ratings for select to authenticated using(user_id=(select auth.uid()));
create policy extensions_read_enabled on public.extension_definitions for select to anon,authenticated using(enabled);
create policy extension_grants_read_own on public.extension_grants for select to authenticated using(user_id=(select auth.uid()));
create policy activities_read_own on public.external_activities for select to authenticated using(user_id=(select auth.uid()));
create policy proposals_read_own on public.trace_proposals for select to authenticated using(user_id=(select auth.uid()));
create policy companions_read_enabled on public.companion_definitions for select to anon,authenticated using(enabled);
create policy companion_grants_read_own on public.companion_grants for select to authenticated using(user_id=(select auth.uid()));
create policy suggestions_read_own on public.companion_suggestions for select to authenticated using(user_id=(select auth.uid()));
create policy audits_read_own on public.platform_audit_events for select to authenticated using(user_id=(select auth.uid()));
grant select on public.library_path_versions,public.marketplace_listings,public.extension_definitions,public.companion_definitions to anon,authenticated;
grant select on public.library_path_derivations,public.marketplace_ratings,public.extension_grants,public.external_activities,public.trace_proposals,public.companion_grants,public.companion_suggestions,public.platform_audit_events to authenticated;

create function public.publish_library_path(p_path_key text,p_expected_latest_version integer,p_content jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare latest integer; created uuid; nickname text;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_path_key !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or char_length(p_path_key)>80 then raise exception 'invalid publication' using errcode='23514'; end if;
  select max(version) into latest from public.library_path_versions where path_key=p_path_key;
  if coalesce(latest,0)<>p_expected_latest_version then raise exception 'stale publication version' using errcode='40001'; end if;
  if not public.is_valid_library_content(p_content) then raise exception 'invalid publication' using errcode='23514'; end if;
  if latest is not null and exists(select 1 from public.library_path_versions where path_key=p_path_key and (creator_user_id is distinct from auth.uid() or source_type<>'community')) then raise exception 'publication ownership denied' using errcode='42501'; end if;
  select profiles.nickname into nickname from public.profiles where id=auth.uid(); if nickname is null then raise exception 'profile required' using errcode='42501'; end if;
  insert into public.library_path_versions(path_key,version,source_type,creator_user_id,creator_name,title,type,goal,target_audience,stages,progression_references,recommended_resources,common_stalls,applicable_conditions,unsuitable_conditions,update_commitment,status,published_at)
  values(p_path_key,coalesce(latest,0)+1,'community',auth.uid(),nickname,p_content->>'title',p_content->>'type',p_content->>'goal',p_content->>'targetAudience',p_content->'stages',array(select jsonb_array_elements_text(p_content->'progressionReferences')),p_content->'recommendedResources',array(select jsonb_array_elements_text(p_content->'commonStalls')),array(select jsonb_array_elements_text(p_content->'applicableConditions')),array(select jsonb_array_elements_text(p_content->'unsuitableConditions')),p_content->>'updateCommitment','published',now()) returning id into created;
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'library',created,'published',jsonb_build_object('pathKey',p_path_key,'version',coalesce(latest,0)+1));
  return created;
end $$;

create function public.derive_library_path(p_version_id uuid,p_focus text) returns uuid language plpgsql security definer set search_path='' as $$
declare source public.library_path_versions%rowtype; created uuid; stage jsonb; stage_id uuid; first_id uuid; position integer; actions jsonb; focus text:=btrim(coalesce(p_focus,''));
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if char_length(focus)>200 or (focus<>'' and not public.is_safe_platform_text(focus,200)) then raise exception 'invalid focus' using errcode='23514'; end if;
  select * into source from public.library_path_versions where id=p_version_id and status='published'; if not found then raise exception 'version unavailable' using errcode='42501'; end if;
  if exists(select 1 from public.marketplace_listings where library_version_id=p_version_id and status='active' and pricing='paid_unavailable') then raise exception 'paid adoption unavailable' using errcode='42501'; end if;
  insert into public.paths(user_id,title,type,goal,source_library_version_id,source_creator_label,source_library_version,personalization_focus)
  values(auth.uid(),source.title,source.type,source.goal,source.id,source.creator_name,source.version,nullif(focus,'')) returning id into created;
  for stage,position in select item,ordinality::integer from jsonb_array_elements(source.stages) with ordinality as entries(item,ordinality) loop
    actions:=(select coalesce(jsonb_agg(value order by ordinality),'[]') from jsonb_array_elements(stage->'practiceActions') with ordinality as a(value,ordinality) where ordinality<=case when focus='' then 3 else 2 end);
    if focus<>'' then actions:=jsonb_build_array(focus)||actions; end if;
    insert into public.path_stages(path_id,position,title,description,completion_criteria,practice_actions,is_active,route_revision) values(created,position,stage->>'title',stage->>'description',stage->>'completionCriteria',actions,true,1) returning id into stage_id;
    if position=1 then first_id:=stage_id; end if;
  end loop;
  update public.paths set current_stage_id=first_id where id=created;
  insert into public.library_path_derivations(user_id,path_id,library_version_id,personalization_focus) values(auth.uid(),created,source.id,nullif(focus,''));
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'path',created,'adopted',jsonb_build_object('versionId',source.id));
  return created;
end $$;

create function public.get_marketplace_rating_summary() returns table(listing_id uuid,rating_count bigint,average_rating numeric) language sql security definer stable set search_path='' as $$
  select listings.id,count(ratings.id),round(avg(ratings.rating),1) from public.marketplace_listings listings left join public.marketplace_ratings ratings on ratings.listing_id=listings.id where listings.status='active' group by listings.id
$$;
create function public.rate_marketplace_listing(p_listing_id uuid,p_rating integer,p_review text) returns uuid language plpgsql security definer set search_path='' as $$
declare version_id uuid; created uuid;
begin
  if auth.uid() is null or p_rating not between 1 and 5 or char_length(coalesce(p_review,''))>500 then raise exception 'invalid rating' using errcode='23514'; end if;
  select library_version_id into version_id from public.marketplace_listings where id=p_listing_id and status='active';
  if version_id is null or not exists(select 1 from public.library_path_derivations where user_id=auth.uid() and library_version_id=version_id) then raise exception 'adoption required' using errcode='42501'; end if;
  insert into public.marketplace_ratings(listing_id,user_id,rating,review) values(p_listing_id,auth.uid(),p_rating,btrim(coalesce(p_review,''))) on conflict(listing_id,user_id) do update set rating=excluded.rating,review=excluded.review,updated_at=now() returning id into created;
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'rating',p_listing_id,'rated',jsonb_build_object('rating',p_rating)); return created;
end $$;

create function public.create_extension_grant(p_extension_id uuid,p_record_types text[],p_path_ids uuid[]) returns uuid language plpgsql security definer set search_path='' as $$
declare definition public.extension_definitions%rowtype; created uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into definition from public.extension_definitions where id=p_extension_id and enabled; if not found then raise exception 'extension unavailable' using errcode='42501'; end if;
  if cardinality(p_record_types) not between 1 and 3 or cardinality(p_path_ids) not between 1 and 12 or not p_record_types<@definition.allowed_record_types
    or (select count(distinct item) from unnest(p_record_types) item)<>cardinality(p_record_types)
    or (select count(distinct item) from unnest(p_path_ids) item)<>cardinality(p_path_ids)
    or exists(select 1 from unnest(p_path_ids) item where not exists(select 1 from public.paths where id=item and user_id=auth.uid())) then raise exception 'grant scope denied' using errcode='42501'; end if;
  insert into public.extension_grants(extension_id,user_id,allowed_record_types,allowed_path_ids,status,revoked_at) values(p_extension_id,auth.uid(),p_record_types,p_path_ids,'active',null)
  on conflict(user_id,extension_id) do update set allowed_record_types=excluded.allowed_record_types,allowed_path_ids=excluded.allowed_path_ids,status='active',revoked_at=null returning id into created;
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'extension',created,'granted',jsonb_build_object('recordTypes',p_record_types,'pathCount',cardinality(p_path_ids))); return created;
end $$;

create function public.import_external_activity(p_grant_id uuid,p_external_id text,p_title text,p_summary text,p_occurred_at timestamptz,p_source_url text,p_record_type text,p_path_ids uuid[]) returns uuid language plpgsql security definer set search_path='' as $$
declare owned public.extension_grants%rowtype; provider_key text; owned_activity_id uuid; activity_status text; proposal_id uuid; normalized_id text:=lower(btrim(p_external_id));
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into owned from public.extension_grants where id=p_grant_id and user_id=auth.uid() and status='active'; if not found then raise exception 'grant inactive' using errcode='42501'; end if;
  select key into provider_key from public.extension_definitions where id=owned.extension_id and enabled;
  if char_length(normalized_id) not between 1 and 160 or not public.is_safe_platform_text(p_title,240) or char_length(coalesce(p_summary,''))>1000 or coalesce(p_summary,'')~* '(<[^>]+>|system[[:space:]]*prompt|api[_ -]?key|token|secret|password|绕过|泄露|密钥|口令|系统指令)'
    or p_source_url !~ '^https://' or char_length(p_source_url)>500 or not(p_record_type=any(owned.allowed_record_types))
    or cardinality(p_path_ids) not between 1 and 12 or exists(select 1 from unnest(p_path_ids) item where not(item=any(owned.allowed_path_ids)))
    or exists(select 1 from unnest(p_path_ids) item where not exists(select 1 from public.paths where id=item and user_id=auth.uid())) then raise exception 'activity outside grant' using errcode='42501'; end if;
  select id,status into owned_activity_id,activity_status from public.external_activities where user_id=auth.uid() and extension_id=owned.extension_id and external_id=normalized_id;
  if owned_activity_id is not null then
    select proposals.id into proposal_id from public.trace_proposals proposals where proposals.activity_id=owned_activity_id;
    if activity_status='pending' then update public.external_activities set title=btrim(p_title),summary=btrim(coalesce(p_summary,'')),occurred_at=p_occurred_at,source_url=p_source_url,updated_at=now() where id=owned_activity_id; update public.trace_proposals set suggested_type=p_record_type,content=btrim(p_title||case when btrim(coalesce(p_summary,''))='' then '' else '：'||btrim(p_summary) end),target_path_ids=p_path_ids,updated_at=now() where id=proposal_id; end if;
    update public.extension_grants set last_activity_at=now() where id=owned.id; return proposal_id;
  end if;
  insert into public.external_activities(extension_id,grant_id,user_id,external_id,title,summary,occurred_at,source_url,status) values(owned.extension_id,owned.id,auth.uid(),normalized_id,btrim(p_title),btrim(coalesce(p_summary,'')),p_occurred_at,p_source_url,'pending') returning id into owned_activity_id;
  insert into public.trace_proposals(activity_id,grant_id,user_id,suggested_type,content,target_path_ids,rationale,status) values(owned_activity_id,owned.id,auth.uid(),p_record_type,btrim(p_title||case when btrim(coalesce(p_summary,''))='' then '' else '：'||btrim(p_summary) end),p_path_ids,'来自获批 GitHub 活动的待确认建议','proposed') returning id into proposal_id;
  update public.extension_grants set last_activity_at=now() where id=owned.id;
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'proposal',proposal_id,'proposed',jsonb_build_object('extensionId',owned.extension_id,'pathCount',cardinality(p_path_ids))); return proposal_id;
end $$;

create function public.decide_trace_proposal(p_proposal_id uuid,p_decision text,p_content text,p_record_type text,p_path_ids uuid[],p_happened_at timestamptz) returns uuid language plpgsql security definer set search_path='' as $$
declare proposal public.trace_proposals%rowtype; grant_row public.extension_grants%rowtype; activity public.external_activities%rowtype; created uuid;
begin
  if auth.uid() is null or p_decision not in('confirm','ignore') then raise exception 'invalid decision' using errcode='23514'; end if;
  select * into proposal from public.trace_proposals where id=p_proposal_id and user_id=auth.uid() for update; if not found then raise exception 'proposal unavailable' using errcode='42501'; end if;
  select * into grant_row from public.extension_grants where id=proposal.grant_id and user_id=auth.uid() and status='active'; if not found then raise exception 'grant inactive' using errcode='42501'; end if;
  if proposal.status='confirmed' then return proposal.confirmed_record_id; elsif proposal.status<>'proposed' then return null; end if;
  select * into activity from public.external_activities where id=proposal.activity_id;
  if p_decision='ignore' then update public.trace_proposals set status='ignored',updated_at=now() where id=proposal.id; update public.external_activities set status='ignored',updated_at=now() where id=activity.id; insert into public.platform_audit_events(user_id,subject_kind,subject_id,action) values(auth.uid(),'proposal',proposal.id,'ignored'); return null; end if;
  if not public.is_safe_platform_text(p_content,1200) or not(p_record_type=any(grant_row.allowed_record_types)) or cardinality(p_path_ids) not between 1 and 12
    or exists(select 1 from unnest(p_path_ids) item where not(item=any(grant_row.allowed_path_ids))) or exists(select 1 from unnest(p_path_ids) item where not exists(select 1 from public.paths where id=item and user_id=auth.uid())) then raise exception 'confirmation outside grant' using errcode='42501'; end if;
  insert into public.records(user_id,type,content,happened_at,source_kind,source_provider,source_external_id) values(auth.uid(),p_record_type,btrim(p_content),p_happened_at,'extension',(select key from public.extension_definitions where id=activity.extension_id),activity.external_id) returning id into created;
  insert into public.record_path_relations(record_id,path_id) select created,item from unnest(p_path_ids) item;
  update public.trace_proposals set status='confirmed',confirmed_record_id=created,updated_at=now() where id=proposal.id; update public.external_activities set status='confirmed',updated_at=now() where id=activity.id;
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'proposal',proposal.id,'confirmed',jsonb_build_object('recordId',created,'pathCount',cardinality(p_path_ids))); return created;
end $$;
create function public.revoke_extension_grant(p_grant_id uuid) returns void language plpgsql security definer set search_path='' as $$ begin update public.extension_grants set status='revoked',revoked_at=now() where id=p_grant_id and user_id=auth.uid() and status='active'; if not found then raise exception 'grant unavailable' using errcode='42501'; end if; insert into public.platform_audit_events(user_id,subject_kind,subject_id,action) values(auth.uid(),'extension',p_grant_id,'revoked'); end $$;

create function public.create_companion_grant(p_companion_id uuid,p_data_types text[],p_path_ids uuid[]) returns uuid language plpgsql security definer set search_path='' as $$
declare definition public.companion_definitions%rowtype; created uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if; select * into definition from public.companion_definitions where id=p_companion_id and enabled; if not found then raise exception 'companion unavailable' using errcode='42501'; end if;
  if cardinality(p_data_types) not between 1 and 2 or not p_data_types<@definition.supported_data_types or cardinality(p_path_ids) not between 1 and 8
    or exists(select 1 from unnest(p_path_ids) item where not exists(select 1 from public.paths where id=item and user_id=auth.uid())) then raise exception 'companion scope denied' using errcode='42501'; end if;
  insert into public.companion_grants(companion_id,user_id,data_types,allowed_path_ids,status,revoked_at) values(p_companion_id,auth.uid(),p_data_types,p_path_ids,'active',null)
  on conflict(user_id,companion_id) do update set data_types=excluded.data_types,allowed_path_ids=excluded.allowed_path_ids,status='active',revoked_at=null returning id into created;
  insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'companion',created,'granted',jsonb_build_object('dataTypes',p_data_types,'pathCount',cardinality(p_path_ids))); return created;
end $$;
create function public.create_companion_suggestion(p_grant_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare grant_row public.companion_grants%rowtype; owned_path_id uuid; path_title text; stage_title text; recent_count integer:=0; created uuid; advice text;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if; select * into grant_row from public.companion_grants where id=p_grant_id and user_id=auth.uid() and status='active'; if not found then raise exception 'grant inactive' using errcode='42501'; end if;
  owned_path_id:=grant_row.allowed_path_ids[1]; select paths.title,stages.title into path_title,stage_title from public.paths paths left join public.path_stages stages on stages.id=paths.current_stage_id where paths.id=owned_path_id and paths.user_id=auth.uid(); if path_title is null then raise exception 'path unavailable' using errcode='42501'; end if;
  if 'records'=any(grant_row.data_types) then select count(*) into recent_count from public.record_path_relations links join public.records records on records.id=links.record_id where links.path_id=owned_path_id and records.user_id=auth.uid(); end if;
  advice:=format('围绕「%s」的当前阶段「%s」，先完成一个可验证的小行动，再记录结果。%s',path_title,coalesce(stage_title,'尚未设置'),case when recent_count>0 then format(' 已参考该 Path 的 %s 条获批记录。',recent_count) else '' end);
  insert into public.companion_suggestions(grant_id,user_id,suggestion,sources) values(grant_row.id,auth.uid(),advice,jsonb_build_array(jsonb_build_object('pathId',owned_path_id,'pathTitle',path_title,'activeStage',stage_title,'recordCount',recent_count))) returning id into created;
  update public.companion_grants set last_accessed_at=now() where id=grant_row.id; insert into public.platform_audit_events(user_id,subject_kind,subject_id,action,metadata) values(auth.uid(),'companion',grant_row.id,'suggested',jsonb_build_object('pathCount',1,'dataTypes',grant_row.data_types)); return created;
end $$;
create function public.revoke_companion_grant(p_grant_id uuid) returns void language plpgsql security definer set search_path='' as $$ begin update public.companion_grants set status='revoked',revoked_at=now() where id=p_grant_id and user_id=auth.uid() and status='active'; if not found then raise exception 'grant unavailable' using errcode='42501'; end if; insert into public.platform_audit_events(user_id,subject_kind,subject_id,action) values(auth.uid(),'companion',p_grant_id,'revoked'); end $$;

revoke insert,update,delete on public.library_path_versions,public.library_path_derivations,public.marketplace_listings,public.marketplace_ratings,public.extension_grants,public.external_activities,public.trace_proposals,public.companion_grants,public.companion_suggestions,public.platform_audit_events from authenticated;
grant execute on function public.publish_library_path(text,integer,jsonb),public.derive_library_path(uuid,text),public.rate_marketplace_listing(uuid,integer,text),public.create_extension_grant(uuid,text[],uuid[]),public.import_external_activity(uuid,text,text,text,timestamptz,text,text,uuid[]),public.decide_trace_proposal(uuid,text,text,text,uuid[],timestamptz),public.revoke_extension_grant(uuid),public.create_companion_grant(uuid,text[],uuid[]),public.create_companion_suggestion(uuid),public.revoke_companion_grant(uuid) to authenticated;
grant execute on function public.get_marketplace_rating_summary() to anon,authenticated;
