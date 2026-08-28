begin;
create extension if not exists pgtap with schema extensions;
select plan(70);

select has_table('public','library_path_versions','Library versions exist');
select has_table('public','library_path_derivations','Private derivations exist');
select has_table('public','marketplace_listings','Listings exist');
select has_table('public','marketplace_ratings','Eligible ratings exist');
select has_table('public','extension_definitions','Extension definitions exist');
select has_table('public','extension_grants','Extension grants exist');
select has_table('public','external_activities','External activities exist');
select has_table('public','trace_proposals','Trace proposals exist');
select has_table('public','companion_definitions','Companion definitions exist');
select has_table('public','companion_grants','Companion grants exist');
select has_table('public','companion_suggestions','Companion suggestions exist');
select has_table('public','platform_audit_events','Minimized audits exist');
select has_function('public','publish_library_path',array['text','integer','jsonb'],'Publish RPC exists');
select has_function('public','derive_library_path',array['uuid','text'],'Derive RPC exists');
select has_function('public','rate_marketplace_listing',array['uuid','integer','text'],'Rating RPC exists');
select has_function('public','create_extension_grant',array['uuid','text[]','uuid[]'],'Extension grant RPC exists');
select has_function('public','import_external_activity',array['uuid','text','text','text','timestamptz','text','text','uuid[]'],'Import RPC exists');
select has_function('public','decide_trace_proposal',array['uuid','text','text','text','uuid[]','timestamptz'],'Proposal decision RPC exists');
select has_function('public','revoke_extension_grant',array['uuid'],'Extension revoke RPC exists');
select has_function('public','create_companion_grant',array['uuid','text[]','uuid[]'],'Companion grant RPC exists');
select has_function('public','create_companion_suggestion',array['uuid'],'Suggestion RPC exists');
select has_function('public','revoke_companion_grant',array['uuid'],'Companion revoke RPC exists');
select is((select count(*) from public.library_path_versions where status='published'),3::bigint,'Three published pilot versions are seeded');
select is((select count(*) from public.marketplace_listings where status='active'),2::bigint,'Two pilot listings are seeded');
select is((select count(*) from public.extension_definitions),1::bigint,'One manual Extension is seeded');
select is((select count(*) from public.companion_definitions),2::bigint,'Two scoped Companions are seeded');

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','platform-a@example.test','','{}','{}',now(),now()),
('20000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','platform-b@example.test','','{}','{}',now(),now());
insert into public.profiles(id,nickname,onboarding_completed) values
('20000000-0000-0000-0000-000000000001','创作者甲',true),
('20000000-0000-0000-0000-000000000002','用户乙',true);
insert into public.paths(id,user_id,title,type,goal,status) values
('20100000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','甲的编程径','skill','完成工具','active'),
('20100000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','乙的私有径','creation','完成文章','active');
insert into public.path_stages(path_id,position,title,description,completion_criteria,is_active,practice_actions) values
('20100000-0000-0000-0000-000000000001',1,'实现核心','实现核心流程','测试通过',true,'["实现"]'),
('20100000-0000-0000-0000-000000000002',1,'整理结构','整理文章结构','大纲完成',true,'["整理"]');
update public.paths set current_stage_id=(select id from public.path_stages where path_id=public.paths.id limit 1);

set local role anon;
select is((select count(*) from public.library_path_versions),3::bigint,'Anonymous users see published catalog only');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',true);
select lives_ok($$select public.publish_library_path('community-test',0,'{"title":"社区测试径","type":"skill","goal":"完成稳定练习","targetAudience":"有基础的学习者","stages":[{"order":1,"title":"观察","description":"观察现状","completionCriteria":"留下记录","practiceActions":["记录"]},{"order":2,"title":"练习","description":"完成练习","completionCriteria":"提交作品","practiceActions":["练习"]},{"order":3,"title":"复盘","description":"复盘过程","completionCriteria":"形成总结","practiceActions":["复盘"]}],"progressionReferences":["真实作品"],"recommendedResources":[{"title":"公开指南","url":"https://example.com/guide"}],"commonStalls":["目标过大"],"applicableConditions":["每周有时间"],"unsuitableConditions":["需要医疗诊断"],"updateCommitment":"每季度复核"}'::jsonb)$$,'Creator publishes version one');
select lives_ok($$select public.publish_library_path('community-test',1,'{"title":"社区测试径新版","type":"skill","goal":"完成稳定练习","targetAudience":"有基础的学习者","stages":[{"order":1,"title":"观察","description":"观察现状","completionCriteria":"留下记录","practiceActions":["记录"]},{"order":2,"title":"练习","description":"完成练习","completionCriteria":"提交作品","practiceActions":["练习"]},{"order":3,"title":"复盘","description":"复盘过程","completionCriteria":"形成总结","practiceActions":["复盘"]}],"progressionReferences":["真实作品"],"recommendedResources":[{"title":"公开指南","url":"https://example.com/guide"}],"commonStalls":["目标过大"],"applicableConditions":["每周有时间"],"unsuitableConditions":["需要医疗诊断"],"updateCommitment":"每季度复核"}'::jsonb)$$,'Creator publishes immutable version two');
select is((select title from public.library_path_versions where path_key='community-test' and version=1),'社区测试径','Old creator version stays unchanged');
select throws_ok($$select public.publish_library_path('community-test',0,'{}'::jsonb)$$,'40001',null,'Stale creator version is rejected');
select throws_ok($$insert into public.library_path_versions(path_key,version,source_type,creator_user_id,creator_name,title,type,goal,target_audience,stages,progression_references,recommended_resources,common_stalls,applicable_conditions,unsuitable_conditions,update_commitment,status) values('bypass',1,'community',auth.uid(),'甲','绕过','skill','绕过','绕过','[]','{}','[]','{}','{}','{}','绕过','published')$$,'42501',null,'Direct publication writes are denied');

select lives_ok($$select public.derive_library_path((select id from public.library_path_versions where path_key='deep-reading' and version=1),'围绕系统设计')$$,'Free Library version can be adopted');
select is((select count(*) from public.paths where source_library_version_id is not null and user_id=auth.uid()),1::bigint,'Adoption creates one independent Path');
select is((select count(*) from public.library_path_derivations where user_id=auth.uid()),1::bigint,'Private derivation is recorded');
select is((select source_library_version from public.paths where source_library_version_id is not null),1,'Owned Path preserves source version');
select lives_ok($$update public.paths set title='我的独立阅读径' where source_library_version_id is not null$$,'Adopter can edit the owned copy');
select is((select title from public.library_path_versions where path_key='deep-reading'),'深度阅读与表达','Editing owned Path does not change upstream');
select throws_ok($$select public.derive_library_path((select library_version_id from public.marketplace_listings where pricing='paid_unavailable'),'')$$,'42501',null,'Unavailable paid listing cannot be adopted');
select lives_ok($$select public.rate_marketplace_listing((select id from public.marketplace_listings where pricing='free'),5,'来源清楚')$$,'Adopter can rate an adopted free listing');
select is((select rating_count from public.get_marketplace_rating_summary() where listing_id=(select id from public.marketplace_listings where pricing='free')),1::bigint,'Public rating summary contains one qualified rating');

select throws_ok($$select public.create_extension_grant((select id from public.extension_definitions limit 1),array['trace'],array['20100000-0000-0000-0000-000000000002']::uuid[])$$,'42501',null,'Extension grant rejects another user Path');
select lives_ok($$select public.create_extension_grant((select id from public.extension_definitions limit 1),array['trace'],array['20100000-0000-0000-0000-000000000001']::uuid[])$$,'Owner creates an exact Extension grant');
select throws_ok($$insert into public.external_activities(extension_id,grant_id,user_id,external_id,title,occurred_at,source_url,status) select extension_id,id,user_id,'bypass','绕过',now(),'https://example.com','pending' from public.extension_grants limit 1$$,'42501',null,'Direct external activity writes are denied');
select lives_ok($$select public.import_external_activity((select id from public.extension_grants limit 1),'event-42','完成权限修复','含测试',now(),'https://github.com/example/repo/pull/42','trace',array['20100000-0000-0000-0000-000000000001']::uuid[])$$,'Activity import creates a candidate');
select is((select count(*) from public.records where source_kind='extension'),0::bigint,'No real record exists before confirmation');
select lives_ok($$select public.import_external_activity((select id from public.extension_grants limit 1),'event-42','完成权限修复','重复同步',now(),'https://github.com/example/repo/pull/42','trace',array['20100000-0000-0000-0000-000000000001']::uuid[])$$,'Duplicate import returns the same candidate');
select is((select count(*) from public.external_activities where external_id='event-42'),1::bigint,'Duplicate import keeps one activity');
select is((select count(*) from public.trace_proposals),1::bigint,'Duplicate import keeps one proposal');
select lives_ok($$select public.decide_trace_proposal((select id from public.trace_proposals limit 1),'confirm','完成权限修复','trace',array['20100000-0000-0000-0000-000000000001']::uuid[],now())$$,'User confirms the candidate');
select is((select count(*) from public.records where source_kind='extension'),1::bigint,'Confirmation creates one sourced record');
select is((select source_provider from public.records where source_kind='extension'),'github-activity-manual','Record keeps provider provenance');
select is((select count(*) from public.record_path_relations where path_id='20100000-0000-0000-0000-000000000001'),1::bigint,'Confirmed record links only to granted Path');
select lives_ok($$select public.import_external_activity((select id from public.extension_grants limit 1),'event-42','完成权限修复','确认后重复',now(),'https://github.com/example/repo/pull/42','trace',array['20100000-0000-0000-0000-000000000001']::uuid[])$$,'Confirmed duplicate remains idempotent');
select is((select count(*) from public.records where source_kind='extension'),1::bigint,'Confirmed duplicate creates no second record');
select lives_ok($$select public.revoke_extension_grant((select id from public.extension_grants limit 1))$$,'Extension grant can be revoked');
select throws_ok($$select public.import_external_activity((select id from public.extension_grants limit 1),'event-43','新活动','',now(),'https://github.com/example/repo/pull/43','trace',array['20100000-0000-0000-0000-000000000001']::uuid[])$$,'42501',null,'Revoked Extension cannot import');

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000002',true);
select is((select count(*) from public.extension_grants),0::bigint,'User B cannot see User A grants');
select is((select count(*) from public.trace_proposals),0::bigint,'User B cannot see User A proposals');
select is((select count(*) from public.library_path_derivations),0::bigint,'User B cannot see User A adoptions');

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',true);
select throws_ok($$select public.create_companion_grant((select id from public.companion_definitions limit 1),array['path'],array['20100000-0000-0000-0000-000000000002']::uuid[])$$,'42501',null,'Companion grant rejects another user Path');
select lives_ok($$select public.create_companion_grant((select id from public.companion_definitions where key='programming-mentor'),array['path','records'],array['20100000-0000-0000-0000-000000000001']::uuid[])$$,'Owner creates a minimum Companion grant');
select lives_ok($$select public.create_companion_suggestion((select id from public.companion_grants limit 1))$$,'Scoped Companion creates advice');
select ok((select sources @> '[{"pathId":"20100000-0000-0000-0000-000000000001"}]'::jsonb from public.companion_suggestions limit 1),'Suggestion identifies the granted Path');
select ok(not ((select sources::text from public.companion_suggestions limit 1) like '%20100000-0000-0000-0000-000000000002%'),'Suggestion excludes ungranted Path');
select lives_ok($$select public.revoke_companion_grant((select id from public.companion_grants limit 1))$$,'Companion grant can be revoked');
select throws_ok($$select public.create_companion_suggestion((select id from public.companion_grants limit 1))$$,'42501',null,'Revoked Companion cannot read again');
select ok(not exists(select 1 from public.platform_audit_events where metadata::text ~* '完成权限修复|含测试|我的独立阅读径'),'Audit metadata excludes private prose');

reset role;
delete from auth.users where id='20000000-0000-0000-0000-000000000001';
select is((select count(*) from public.extension_grants where user_id='20000000-0000-0000-0000-000000000001'),0::bigint,'Account deletion cleans Extension grants');
select is((select count(*) from public.companion_grants where user_id='20000000-0000-0000-0000-000000000001'),0::bigint,'Account deletion cleans Companion grants');

select * from finish();
rollback;
