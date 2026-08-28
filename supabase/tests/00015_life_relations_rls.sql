begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('15000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','relation-a@example.test','','{}','{}',now(),now()),
  ('15000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','relation-b@example.test','','{}','{}',now(),now());
insert into public.profiles (id,nickname,onboarding_completed) values
  ('15000000-0000-0000-0000-000000000001','关系用户 A',true),
  ('15000000-0000-0000-0000-000000000002','关系用户 B',true);
insert into public.paths (id,user_id,title,type,goal) values
  ('15100000-0000-0000-0000-000000000001','15000000-0000-0000-0000-000000000001','表达之径','skill','稳定表达'),
  ('15100000-0000-0000-0000-000000000002','15000000-0000-0000-0000-000000000002','私有路线','skill','私有目标');
insert into public.path_stages (id,path_id,position,title,description,completion_criteria) values
  ('15200000-0000-0000-0000-000000000001','15100000-0000-0000-0000-000000000001',1,'开始表达','开始','有记录'),
  ('15200000-0000-0000-0000-000000000002','15100000-0000-0000-0000-000000000001',2,'稳定表达','稳定','有反馈');
update public.paths set current_stage_id='15200000-0000-0000-0000-000000000001' where id='15100000-0000-0000-0000-000000000001';
insert into public.records (id,user_id,type,content,happened_at) values
  ('15300000-0000-0000-0000-000000000001','15000000-0000-0000-0000-000000000001','belief','公开反馈值得认真对待','2026-07-01T08:00:00Z'),
  ('15300000-0000-0000-0000-000000000002','15000000-0000-0000-0000-000000000001','trace','完成第一次公开分享','2026-07-10T08:00:00Z'),
  ('15300000-0000-0000-0000-000000000003','15000000-0000-0000-0000-000000000002','trace','用户 B 私有记录','2026-07-11T08:00:00Z');
insert into public.progression_events (id,user_id,path_id,from_stage_id,target_stage_id,reason,happened_at) values
  ('15400000-0000-0000-0000-000000000001','15000000-0000-0000-0000-000000000001','15100000-0000-0000-0000-000000000001','15200000-0000-0000-0000-000000000001','15200000-0000-0000-0000-000000000002','完成了真实表达','2026-07-20T08:00:00Z');

set local role authenticated;
select set_config('request.jwt.claim.sub','15000000-0000-0000-0000-000000000001',true);
select public.create_profile_fact('preference','我偏好真实反馈','反馈偏好','2026-07-01T08:00:00Z');
select public.create_belief_topic('反馈价值','反馈价值','公开反馈值得认真对待','2026-07-01T08:00:00Z','15300000-0000-0000-0000-000000000001');

reset role;
select has_table('public','life_relations','Life relations table exists');
select has_table('public','life_relation_evidence','Life relation evidence table exists');
select has_table('public','life_relation_reviews','Life relation reviews table exists');

set local role anon;
select set_config('request.jwt.claim.sub','',true);
select is((select count(*) from public.life_relations),0::bigint,'Anonymous users cannot read relations');

reset role; set local role authenticated;
select set_config('request.jwt.claim.sub','15000000-0000-0000-0000-000000000001',true);
select lives_ok($$select public.create_life_relation(
  'record','15300000-0000-0000-0000-000000000002','belief_version',
  (select id from public.belief_versions limit 1),'supported','这条记录支持了信念 v1',
  '[{"type":"record","id":"15300000-0000-0000-0000-000000000002"}]'::jsonb,'user')$$,
  'User can confirm an explicit record to belief relation');
select is((select status from public.life_relations),'confirmed','User relation starts confirmed');
select is((select count(*) from public.life_relation_evidence),1::bigint,'Relation retains evidence');

select lives_ok($$select public.create_life_relations(jsonb_build_array(
  jsonb_build_object('fromType','profile_item','fromId',(select id from public.profile_items where statement='我偏好真实反馈'),'toType','path','toId','15100000-0000-0000-0000-000000000001','relationType','influenced','statement','这项偏好可能影响表达之径','evidence',jsonb_build_array(jsonb_build_object('type','profile_item','id',(select id from public.profile_items where statement='我偏好真实反馈')))),
  jsonb_build_object('fromType','path_stage','fromId','15200000-0000-0000-0000-000000000001','toType','progression_event','toId','15400000-0000-0000-0000-000000000001','relationType','preceded','statement','开始表达随后形成一次进境','evidence','[{"type":"progression_event","id":"15400000-0000-0000-0000-000000000001"}]'::jsonb)
))$$,'AI batch accepts owned nodes across all six node types');
select is((select count(*) from public.life_relations where status='proposed'),2::bigint,'AI relations always begin proposed');
select is((select count(distinct relation_type) from public.life_relations),3::bigint,'Stored relations retain supported, influenced and preceded types');

select lives_ok($$select public.create_life_relation('belief_version',(select id from public.belief_versions limit 1),'path','15100000-0000-0000-0000-000000000001','challenged','新信念可能挑战原路线','[{"type":"record","id":"15300000-0000-0000-0000-000000000001"}]','ai')$$,'Challenged relation is supported');
select lives_ok($$select public.create_life_relation('record','15300000-0000-0000-0000-000000000001','profile_item',(select id from public.profile_items where statement='我偏好真实反馈'),'revised','这条信念可能促成一次修正','[{"type":"record","id":"15300000-0000-0000-0000-000000000001"}]','ai')$$,'Revised relation is supported');
select is((select count(distinct relation_type) from public.life_relations),5::bigint,'All five relation types are supported');
select throws_ok($$select public.create_life_relation('record','15300000-0000-0000-0000-000000000002','record','15300000-0000-0000-0000-000000000002','supported','自我关系','[{"type":"record","id":"15300000-0000-0000-0000-000000000002"}]','ai')$$,'23514',null,'Self-relations are rejected');
select throws_ok($$select public.create_life_relation('record','15300000-0000-0000-0000-000000000002','path','15100000-0000-0000-0000-000000000001','caused','不支持','[{"type":"record","id":"15300000-0000-0000-0000-000000000002"}]','ai')$$,'23514',null,'Unsupported relation types are rejected');
select throws_ok($$select public.create_life_relation('record','15300000-0000-0000-0000-000000000002','path','15100000-0000-0000-0000-000000000001','supported','无来源 AI 关系','[]','ai')$$,'23514',null,'AI relation requires evidence');
select throws_ok($$select public.create_life_relation('record','15300000-0000-0000-0000-000000000003','path','15100000-0000-0000-0000-000000000001','supported','越权端点','[{"type":"record","id":"15300000-0000-0000-0000-000000000002"}]','ai')$$,'42501',null,'Cross-user endpoints are rejected');

select lives_ok($$select public.review_life_relation((select id from public.life_relations where status='proposed' order by created_at limit 1),'reject',null,null,(select updated_at from public.life_relations where status='proposed' order by created_at limit 1))$$,'Owner can reject a proposed relation');
select is((select count(*) from public.life_relations where status='rejected'),1::bigint,'Rejected relation remains stored');
select is((select count(*) from public.life_relation_reviews where decision='reject'),1::bigint,'Rejection appends a review');
select lives_ok($$select public.review_life_relation((select id from public.life_relations where status='proposed' order by created_at limit 1),'correct','supported','修正后只表达支持关系',(select updated_at from public.life_relations where status='proposed' order by created_at limit 1))$$,'Owner can correct a proposed relation');
select is((select count(*) from public.life_relations where status='corrected'),1::bigint,'Old relation is preserved as corrected');
select is((select count(*) from public.life_relations newer join public.life_relations old on newer.supersedes_relation_id=old.id where newer.status='confirmed'),1::bigint,'Correction creates a confirmed replacement');
select is((select count(*) from public.life_relation_reviews where decision='correct'),1::bigint,'Correction appends a review');
select throws_ok($$select public.review_life_relation((select id from public.life_relations where status='proposed' limit 1),'confirm',null,null,'2000-01-01T00:00:00Z')$$,'40001',null,'Stale relation review is rejected');

reset role; set local role authenticated;
select set_config('request.jwt.claim.sub','15000000-0000-0000-0000-000000000002',true);
select is((select count(*) from public.life_relations),0::bigint,'User B cannot read User A relations');
select throws_ok($$select public.review_life_relation((select id from public.life_relations limit 1),'confirm',null,null,now())$$,'42501',null,'User B cannot review User A relation');
reset role;
delete from auth.users where id='15000000-0000-0000-0000-000000000001';
select is((select count(*) from public.life_relations),0::bigint,'Deleting account cascades relations');
select is((select count(*) from public.life_relation_reviews),0::bigint,'Deleting account cascades relation reviews');
select * from finish();
rollback;
