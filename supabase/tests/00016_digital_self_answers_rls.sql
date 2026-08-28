begin;
create extension if not exists pgtap with schema extensions;
select plan(15);
insert into auth.users (id,instance_id,aud,role,email,encrypted_password,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
('16000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','answer-a@example.test','','{}','{}',now(),now()),
('16000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','answer-b@example.test','','{}','{}',now(),now());
insert into public.profiles(id,nickname,onboarding_completed) values
('16000000-0000-0000-0000-000000000001','问答用户 A',true),('16000000-0000-0000-0000-000000000002','问答用户 B',true);
insert into public.records(id,user_id,type,content,happened_at) values
('16100000-0000-0000-0000-000000000001','16000000-0000-0000-0000-000000000001','trace','第一次表达记录','2026-07-01T08:00:00Z'),
('16100000-0000-0000-0000-000000000002','16000000-0000-0000-0000-000000000002','trace','用户 B 私有记录','2026-07-02T08:00:00Z');
select has_table('public','digital_self_answer_sessions','Answer sessions table exists');
select has_table('public','digital_self_answer_sources','Answer sources table exists');
select is((select count(*) from information_schema.columns where table_schema='public' and table_name in ('digital_self_answer_sessions','digital_self_answer_sources') and column_name in ('raw_body','source_body','content_copy')),0::bigint,'Answer storage has no raw source body column');
set local role anon; select set_config('request.jwt.claim.sub','',true);
select is((select count(*) from public.digital_self_answer_sessions),0::bigint,'Anonymous users cannot read answer sessions');
reset role; set local role authenticated; select set_config('request.jwt.claim.sub','16000000-0000-0000-0000-000000000001',true);
select lives_ok($$select public.save_digital_self_answer('我是怎么变化的？','{"summary":"两次记录显示表达更稳定","observations":[{"statement":"表达正在改善","classification":"evidence_inference","evidenceIndexes":[0],"uncertainty":"meaningful"}],"conflicts":[],"insufficientEvidence":false,"missingEvidence":null,"diagnosticBoundary":null}'::jsonb,'[{"type":"record","id":"16100000-0000-0000-0000-000000000001"}]'::jsonb)$$,'Owner can save a validated cited answer');
select is((select count(*) from public.digital_self_answer_sessions),1::bigint,'One session is stored');
select is((select count(*) from public.digital_self_answer_sources),1::bigint,'Used source metadata is stored');
select is((select source_label from public.digital_self_answer_sources),'人生记录','Record body is replaced by a generic source label');
select throws_ok($$select public.save_digital_self_answer('越权问题','{"summary":"越权","observations":[],"conflicts":[],"insufficientEvidence":true,"missingEvidence":"证据不足","diagnosticBoundary":null}'::jsonb,'[{"type":"record","id":"16100000-0000-0000-0000-000000000002"}]'::jsonb)$$,'42501',null,'Cross-user answer sources are rejected');
select throws_ok($$select public.save_digital_self_answer('无引用主张','{"summary":"无引用","observations":[{"statement":"主张","classification":"user_fact","evidenceIndexes":[],"uncertainty":"low"}],"conflicts":[],"insufficientEvidence":false,"missingEvidence":null,"diagnosticBoundary":null}'::jsonb,'[]'::jsonb)$$,'23514',null,'Observation without citation is rejected');
reset role; delete from public.records where id='16100000-0000-0000-0000-000000000001';
select is((select available from public.digital_self_answer_sources),false,'Deleted source becomes unavailable');
select is((select count(*) from public.digital_self_answer_sessions),1::bigint,'Deleting source preserves the answer session');
set local role authenticated; select set_config('request.jwt.claim.sub','16000000-0000-0000-0000-000000000002',true);
select is((select count(*) from public.digital_self_answer_sessions),0::bigint,'User B cannot read User A answers');
reset role; delete from auth.users where id='16000000-0000-0000-0000-000000000001';
select is((select count(*) from public.digital_self_answer_sessions),0::bigint,'Account deletion cascades answer sessions');
select is((select count(*) from public.digital_self_answer_sources),0::bigint,'Account deletion cascades answer sources');
select * from finish(); rollback;
