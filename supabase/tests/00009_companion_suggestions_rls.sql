begin;

create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('b0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'suggestions-a@example.test', '', '{}', '{}', now(), now()),
  ('b0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'suggestions-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values
  ('b1000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', '用户 A 主路', 'skill', '完成主路目标'),
  ('b1000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', '用户 A 旁路', 'creation', '完成旁路目标'),
  ('b1000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', '用户 B 路线', 'skill', '完成 B 目标');

insert into public.path_stages (id, path_id, position, title, description, completion_criteria)
values
  ('b2000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 1, '用户 A 当前阶段', '练习当前能力', '保存真实证据'),
  ('b2000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 1, '用户 A 旁路阶段', '旁路练习', '旁路证据'),
  ('b2000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000003', 1, '用户 B 当前阶段', 'B 练习', 'B 证据');

update public.paths
set current_stage_id = case id
  when 'b1000000-0000-0000-0000-000000000001' then 'b2000000-0000-0000-0000-000000000001'::uuid
  when 'b1000000-0000-0000-0000-000000000002' then 'b2000000-0000-0000-0000-000000000002'::uuid
  else 'b2000000-0000-0000-0000-000000000003'::uuid
end
where id in (
  'b1000000-0000-0000-0000-000000000001',
  'b1000000-0000-0000-0000-000000000002',
  'b1000000-0000-0000-0000-000000000003'
);

insert into public.records (id, user_id, type, content, happened_at)
values
  ('b3000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'trace', '用户 A 主路足迹', now()),
  ('b3000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'trace', '用户 A 旁路足迹', now()),
  ('b3000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 'trace', '用户 B 足迹', now());

insert into public.record_path_relations (record_id, path_id)
values
  ('b3000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001'),
  ('b3000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002'),
  ('b3000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000003');

select has_table('public', 'companion_suggestion_sessions', 'Companion suggestion sessions table exists');
select has_column('public', 'companion_suggestion_sessions', 'actions', 'Suggestion actions are stored as structured JSON');
select has_column('public', 'companion_suggestion_sessions', 'evidence_record_ids', 'Only actual evidence record IDs are persisted');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.companion_suggestion_sessions), 0::bigint, 'Anonymous users cannot read suggestion sessions');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$ insert into public.companion_suggestion_sessions (
       user_id, path_id, stage_id, available_minutes, context_note, actions, evidence_record_ids
     ) values (
       'b0000000-0000-0000-0000-000000000001',
       'b1000000-0000-0000-0000-000000000001',
       'b2000000-0000-0000-0000-000000000001',
       45, '参考了最近一次真实足迹',
       '[{"title":"完成一次聚焦练习","why":"为当前阶段建立反馈","minutes":20,"evidencePrompt":"记录练习中最不稳定的位置"},{"title":"回看并调整","why":"把反馈转成下一次动作","minutes":15,"evidencePrompt":"记录下一次要保留的做法"}]'::jsonb,
       array['b3000000-0000-0000-0000-000000000001'::uuid]
     ) $$,
  'Owner can persist a validated suggestion session'
);
select is((select count(*) from public.companion_suggestion_sessions), 1::bigint, 'Owner can read their suggestion session');
select is((select jsonb_array_length(actions) from public.companion_suggestion_sessions), 2, 'One to three structured actions are stored');

select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000003', 'b2000000-0000-0000-0000-000000000003', 15, '越权', '[{"title":"越权","why":"越权","minutes":15,"evidencePrompt":"越权"}]'::jsonb) $$,
  '42501', null, 'A user cannot create a session for another owner Path'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 15, '错配阶段', '[{"title":"行动","why":"原因","minutes":15,"evidencePrompt":"证据"}]'::jsonb) $$,
  '23514', null, 'Stage must belong to the same owned Path'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions, evidence_record_ids)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 15, '越权证据', '[{"title":"行动","why":"原因","minutes":15,"evidencePrompt":"证据"}]'::jsonb, array['b3000000-0000-0000-0000-000000000003'::uuid]) $$,
  '23514', null, 'Cross-user Trace IDs are rejected'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions, evidence_record_ids)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 15, '错路证据', '[{"title":"行动","why":"原因","minutes":15,"evidencePrompt":"证据"}]'::jsonb, array['b3000000-0000-0000-0000-000000000002'::uuid]) $$,
  '23514', null, 'Trace IDs must be related to the same Path'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 15, '空行动', '[]'::jsonb) $$,
  '23514', null, 'At least one action is required'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 30, '太多行动', '[{"title":"一","why":"一","minutes":5,"evidencePrompt":"一"},{"title":"二","why":"二","minutes":5,"evidencePrompt":"二"},{"title":"三","why":"三","minutes":5,"evidencePrompt":"三"},{"title":"四","why":"四","minutes":5,"evidencePrompt":"四"}]'::jsonb) $$,
  '23514', null, 'More than three actions are rejected'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 15, '过短行动', '[{"title":"行动","why":"原因","minutes":4,"evidencePrompt":"证据"}]'::jsonb) $$,
  '23514', null, 'Each action must be at least five minutes'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 15, '总时长越界', '[{"title":"行动一","why":"原因一","minutes":10,"evidencePrompt":"证据一"},{"title":"行动二","why":"原因二","minutes":10,"evidencePrompt":"证据二"}]'::jsonb) $$,
  '23514', null, 'Total action minutes cannot exceed available time'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 15, '禁止完成状态', '[{"title":"行动","why":"原因","minutes":15,"evidencePrompt":"证据","completed":true}]'::jsonb) $$,
  '23514', null, 'Completion or status fields cannot be stored in suggestions'
);
select throws_ok(
  $$ insert into public.companion_suggestion_sessions (user_id, path_id, stage_id, available_minutes, context_note, actions)
     values ('b0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 4, '时间过短', '[{"title":"行动","why":"原因","minutes":5,"evidencePrompt":"证据"}]'::jsonb) $$,
  '23514', null, 'Available time must stay within five to 240 minutes'
);

select lives_ok(
  $$ update public.companion_suggestion_sessions set context_note = '用户更新后的上下文说明' $$,
  'Owner can update their suggestion session'
);

reset role;
select set_config('request.jwt.claim.sub', '', true);
insert into public.companion_suggestion_sessions (
  user_id, path_id, stage_id, available_minutes, context_note, actions, evidence_record_ids
) values (
  'b0000000-0000-0000-0000-000000000002',
  'b1000000-0000-0000-0000-000000000003',
  'b2000000-0000-0000-0000-000000000003',
  15, '用户 B 上下文',
  '[{"title":"用户 B 行动","why":"B 原因","minutes":15,"evidencePrompt":"B 证据"}]'::jsonb,
  array['b3000000-0000-0000-0000-000000000003'::uuid]
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.companion_suggestion_sessions), 1::bigint, 'A user sees only their own suggestion sessions');

reset role;
delete from public.paths where id = 'b1000000-0000-0000-0000-000000000001';
select is((select count(*) from public.companion_suggestion_sessions where path_id = 'b1000000-0000-0000-0000-000000000001'), 0::bigint, 'Deleting a Path cascades its suggestion sessions');
select is((select count(*) from public.companion_suggestion_sessions where path_id = 'b1000000-0000-0000-0000-000000000003'), 1::bigint, 'Deleting one Path keeps other owners sessions intact');

select * from finish();
rollback;
