begin;

create extension if not exists pgtap with schema extensions;
select plan(34);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('e0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'adjust-a@example.test', '', '{}', '{}', now(), now()),
  ('e0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'adjust-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values
  ('e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', '用户 A 主路', 'skill', '完成主路目标'),
  ('e1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', '用户 A 第二路', 'skill', '完成第二路目标'),
  ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000002', '用户 B 路线', 'skill', '完成 B 目标');

insert into public.path_stages (id, path_id, position, title, description, completion_criteria)
values
  ('e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 1, '主路基础', '主路基础内容', '主路基础证据'),
  ('e2000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000001', 2, '主路应用', '主路应用内容', '主路应用证据'),
  ('e2000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000001', 3, '主路独立', '主路独立内容', '主路独立证据'),
  ('e2000000-0000-0000-0000-000000000004', 'e1000000-0000-0000-0000-000000000002', 1, '第二路基础', '第二路基础内容', '第二路基础证据'),
  ('e2000000-0000-0000-0000-000000000005', 'e1000000-0000-0000-0000-000000000002', 2, '第二路应用', '第二路应用内容', '第二路应用证据'),
  ('e2000000-0000-0000-0000-000000000006', 'e1000000-0000-0000-0000-000000000002', 3, '第二路独立', '第二路独立内容', '第二路独立证据'),
  ('e2000000-0000-0000-0000-000000000007', 'e1000000-0000-0000-0000-000000000003', 1, '用户 B 阶段', 'B 内容', 'B 证据');

update public.paths set current_stage_id = case id
  when 'e1000000-0000-0000-0000-000000000001' then 'e2000000-0000-0000-0000-000000000001'::uuid
  when 'e1000000-0000-0000-0000-000000000002' then 'e2000000-0000-0000-0000-000000000004'::uuid
  else 'e2000000-0000-0000-0000-000000000007'::uuid
end
where id in ('e1000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000003');

insert into public.records (id, user_id, type, content, happened_at)
values
  ('e3000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'trace', '主路反复卡住一', now()),
  ('e3000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 'trace', '主路反复卡住二', now()),
  ('e3000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', 'trace', '第二路反复卡住一', now()),
  ('e3000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000001', 'trace', '第二路反复卡住二', now()),
  ('e3000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000002', 'trace', 'B 足迹一', now()),
  ('e3000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000002', 'trace', 'B 足迹二', now());

insert into public.record_path_relations (record_id, path_id)
values
  ('e3000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001'),
  ('e3000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000001'),
  ('e3000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000002'),
  ('e3000000-0000-0000-0000-000000000004', 'e1000000-0000-0000-0000-000000000002'),
  ('e3000000-0000-0000-0000-000000000005', 'e1000000-0000-0000-0000-000000000003'),
  ('e3000000-0000-0000-0000-000000000006', 'e1000000-0000-0000-0000-000000000003');

select has_table('public', 'path_adjustment_proposals', 'Adjustment proposals table exists');
select has_table('public', 'path_adjustment_proposal_traces', 'Proposal evidence relation exists');
select has_column('public', 'path_adjustment_proposals', 'status', 'Proposal decision status is stored');
select has_column('public', 'path_adjustment_proposals', 'accepted_version_number', 'Accepted route version is traceable');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.path_adjustment_proposals), 0::bigint, 'Anonymous users cannot read proposals');
select is((select count(*) from public.path_adjustment_proposal_traces), 0::bigint, 'Anonymous users cannot read proposal evidence');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$ select public.propose_path_adjustment(
    'e1000000-0000-0000-0000-000000000001', 'difficulty', '两条足迹出现同类难点', '插入聚焦练习阶段',
    '{"title":"用户 A 主路","goal":"完成主路目标","currentStagePosition":1,"stages":[{"title":"主路基础","learningContent":"主路基础内容","practiceActions":[],"evidenceGuidance":"主路基础证据"},{"title":"主路应用","learningContent":"主路应用内容","practiceActions":[],"evidenceGuidance":"主路应用证据"},{"title":"主路独立","learningContent":"主路独立内容","practiceActions":[],"evidenceGuidance":"主路独立证据"}]}'::jsonb,
    '{"title":"用户 A 主路","goal":"完成主路目标","currentStagePosition":1,"stages":[{"title":"主路基础","learningContent":"主路基础内容","practiceActions":[],"evidenceGuidance":"主路基础证据"},{"title":"聚焦练习：主路基础","learningContent":"只处理反复出现的难点","practiceActions":["完成一次聚焦练习"],"evidenceGuidance":"记录难点前后的变化"},{"title":"主路应用","learningContent":"主路应用内容","practiceActions":[],"evidenceGuidance":"主路应用证据"},{"title":"主路独立","learningContent":"主路独立内容","practiceActions":[],"evidenceGuidance":"主路独立证据"}]}'::jsonb,
    array['e3000000-0000-0000-0000-000000000001'::uuid,'e3000000-0000-0000-0000-000000000002'::uuid]
  ) $$,
  'Owner can create an exact evidence-backed adjustment proposal'
);
select is((select count(*) from public.path_adjustment_proposals), 1::bigint, 'Owner can read the proposal');
select is((select count(*) from public.path_adjustment_proposal_traces), 2::bigint, 'Proposal stores two exact evidence relations');
select is((select before_snapshot ->> 'title' from public.path_adjustment_proposals), '用户 A 主路', 'Before snapshot is preserved exactly');
select is((select jsonb_array_length(after_snapshot -> 'stages') from public.path_adjustment_proposals), 4, 'After snapshot preserves the proposed insertion');

select throws_ok(
  $$ select public.propose_path_adjustment('e1000000-0000-0000-0000-000000000001','difficulty','不足','操作','{"title":"用户 A 主路","goal":"完成主路目标","currentStagePosition":1,"stages":[]}'::jsonb,'{"title":"用户 A 主路","goal":"完成主路目标","currentStagePosition":1,"stages":[]}'::jsonb,array['e3000000-0000-0000-0000-000000000001'::uuid]) $$,
  '23514', null, 'At least two distinct evidence Traces are required'
);
select throws_ok(
  $$ select public.propose_path_adjustment(
       'e1000000-0000-0000-0000-000000000001','difficulty','越权证据','操作',
       (select before_snapshot from public.path_adjustment_proposals where operation = '插入聚焦练习阶段'),
       (select after_snapshot from public.path_adjustment_proposals where operation = '插入聚焦练习阶段'),
       array['e3000000-0000-0000-0000-000000000005'::uuid,'e3000000-0000-0000-0000-000000000006'::uuid]
     ) $$,
  '42501', null, 'Cross-user evidence is rejected'
);
select throws_ok(
  $$ select public.propose_path_adjustment('e1000000-0000-0000-0000-000000000001','difficulty','错快照','操作','{"title":"被篡改"}'::jsonb,'{}'::jsonb,array['e3000000-0000-0000-0000-000000000001'::uuid,'e3000000-0000-0000-0000-000000000002'::uuid]) $$,
  '23514', null, 'Before snapshot must equal the current active route'
);
select throws_ok(
  $$ select public.propose_path_adjustment('e1000000-0000-0000-0000-000000000003','difficulty','越权','操作','{}'::jsonb,'{}'::jsonb,array['e3000000-0000-0000-0000-000000000005'::uuid,'e3000000-0000-0000-0000-000000000006'::uuid]) $$,
  '42501', null, 'A user cannot propose against another owner Path'
);

select lives_ok($$ select public.decide_path_adjustment((select id from public.path_adjustment_proposals where operation = '插入聚焦练习阶段'), 'rejected') $$, 'Owner can reject a proposal');
select is((select status from public.path_adjustment_proposals where operation = '插入聚焦练习阶段'), 'rejected', 'Rejected status is preserved');
select is((select count(*) from public.path_stages where path_id = 'e1000000-0000-0000-0000-000000000001' and is_active), 3::bigint, 'Rejection leaves active route unchanged');
select is((select count(*) from public.path_route_versions where path_id = 'e1000000-0000-0000-0000-000000000001'), 0::bigint, 'Rejection appends no route version');
select throws_ok($$ select public.decide_path_adjustment((select id from public.path_adjustment_proposals where operation = '插入聚焦练习阶段'), 'accepted') $$, '23514', null, 'A decided proposal cannot be decided twice');

select lives_ok(
  $$ select public.propose_path_adjustment(
    'e1000000-0000-0000-0000-000000000001','difficulty','用于过期测试','过期操作',
    '{"title":"用户 A 主路","goal":"完成主路目标","currentStagePosition":1,"stages":[{"title":"主路基础","learningContent":"主路基础内容","practiceActions":[],"evidenceGuidance":"主路基础证据"},{"title":"主路应用","learningContent":"主路应用内容","practiceActions":[],"evidenceGuidance":"主路应用证据"},{"title":"主路独立","learningContent":"主路独立内容","practiceActions":[],"evidenceGuidance":"主路独立证据"}]}'::jsonb,
    '{"title":"用户 A 主路","goal":"完成主路目标","currentStagePosition":1,"stages":[{"title":"主路基础","learningContent":"主路基础内容","practiceActions":[],"evidenceGuidance":"主路基础证据"},{"title":"聚焦练习","learningContent":"聚焦","practiceActions":["练习"],"evidenceGuidance":"记录"},{"title":"主路应用","learningContent":"主路应用内容","practiceActions":[],"evidenceGuidance":"主路应用证据"},{"title":"主路独立","learningContent":"主路独立内容","practiceActions":[],"evidenceGuidance":"主路独立证据"}]}'::jsonb,
    array['e3000000-0000-0000-0000-000000000001'::uuid,'e3000000-0000-0000-0000-000000000002'::uuid]
  ) $$,
  'Owner can create a fresh proposal for stale detection'
);
update public.paths set goal = '外部更新后的目标' where id = 'e1000000-0000-0000-0000-000000000001';
select throws_ok($$ select public.decide_path_adjustment((select id from public.path_adjustment_proposals where operation = '过期操作'), 'accepted') $$, '40001', null, 'Stale proposal acceptance rolls back');
select is((select status from public.path_adjustment_proposals where operation = '过期操作'), 'pending', 'Stale proposal remains pending and Path stays untouched');

select lives_ok(
  $$ select public.propose_path_adjustment(
    'e1000000-0000-0000-0000-000000000002','difficulty','第二路重复难点','第二路插入聚焦阶段',
    '{"title":"用户 A 第二路","goal":"完成第二路目标","currentStagePosition":1,"stages":[{"title":"第二路基础","learningContent":"第二路基础内容","practiceActions":[],"evidenceGuidance":"第二路基础证据"},{"title":"第二路应用","learningContent":"第二路应用内容","practiceActions":[],"evidenceGuidance":"第二路应用证据"},{"title":"第二路独立","learningContent":"第二路独立内容","practiceActions":[],"evidenceGuidance":"第二路独立证据"}]}'::jsonb,
    '{"title":"用户 A 第二路","goal":"完成第二路目标","currentStagePosition":1,"stages":[{"title":"第二路基础","learningContent":"第二路基础内容","practiceActions":[],"evidenceGuidance":"第二路基础证据"},{"title":"聚焦练习：第二路基础","learningContent":"只处理反复出现的难点","practiceActions":["完成一次聚焦练习"],"evidenceGuidance":"记录难点前后的变化"},{"title":"第二路应用","learningContent":"第二路应用内容","practiceActions":[],"evidenceGuidance":"第二路应用证据"},{"title":"第二路独立","learningContent":"第二路独立内容","practiceActions":[],"evidenceGuidance":"第二路独立证据"}]}'::jsonb,
    array['e3000000-0000-0000-0000-000000000003'::uuid,'e3000000-0000-0000-0000-000000000004'::uuid]
  ) $$,
  'Owner can create an adjustment to accept'
);
select lives_ok($$ select public.decide_path_adjustment((select id from public.path_adjustment_proposals where operation = '第二路插入聚焦阶段'), 'accepted') $$, 'Owner can atomically accept a fresh proposal');
select is((select status from public.path_adjustment_proposals where operation = '第二路插入聚焦阶段'), 'accepted', 'Accepted decision is stored');
select is((select count(*) from public.path_stages where path_id = 'e1000000-0000-0000-0000-000000000002' and is_active), 4::bigint, 'Acceptance creates the proposed active route');
select is((select count(*) from public.path_stages where path_id = 'e1000000-0000-0000-0000-000000000002' and not is_active), 3::bigint, 'Acceptance archives the old route');
select is((select title from public.path_stages where id = (select current_stage_id from public.paths where id = 'e1000000-0000-0000-0000-000000000002')), '第二路基础', 'Acceptance retains current-stage position');
select is((select count(*) from public.path_route_versions where path_id = 'e1000000-0000-0000-0000-000000000002'), 2::bigint, 'Acceptance stores before and after versions');
select is((select source from public.path_route_versions where path_id = 'e1000000-0000-0000-0000-000000000002' order by version_number desc limit 1), 'adjustment', 'Accepted version is attributed to adjustment');
select is((select jsonb_array_length(snapshot -> 'stages') from public.path_route_versions where path_id = 'e1000000-0000-0000-0000-000000000002' order by version_number desc limit 1), 4, 'Accepted history preserves the exact after snapshot');

reset role;
select set_config('request.jwt.claim.sub', '', true);
delete from public.paths where id = 'e1000000-0000-0000-0000-000000000002';
select is((select count(*) from public.path_adjustment_proposals where path_id = 'e1000000-0000-0000-0000-000000000002'), 0::bigint, 'Deleting a Path cascades proposals');
select is((select count(*) from public.path_adjustment_proposal_traces where proposal_id not in (select id from public.path_adjustment_proposals)), 0::bigint, 'Deleting proposals cascades evidence relations');

select * from finish();
rollback;
