begin;

create extension if not exists pgtap with schema extensions;
select plan(49);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('12000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'digital-self-a@example.test', '', '{}', '{}', now(), now()),
  ('12000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'digital-self-b@example.test', '', '{}', '{}', now(), now());

insert into public.profiles (id, nickname, life_stage, current_self, onboarding_completed)
values
  ('12000000-0000-0000-0000-000000000001', '用户 A', '职业转型期', '正在建立稳定的表达实践', true),
  ('12000000-0000-0000-0000-000000000002', '用户 B', '探索期', '用户 B 的私有陈述', true);

insert into public.paths (id, user_id, title, type, goal)
values
  ('12100000-0000-0000-0000-000000000001', '12000000-0000-0000-0000-000000000001', '表达之径', 'skill', '稳定完成公开表达'),
  ('12100000-0000-0000-0000-000000000002', '12000000-0000-0000-0000-000000000002', '用户 B 路线', 'skill', '用户 B 私有目标');

insert into public.path_stages (id, path_id, position, title, description, completion_criteria)
values
  ('12200000-0000-0000-0000-000000000001', '12100000-0000-0000-0000-000000000001', 1, '整理表达结构', '完成一次结构练习', '保存结构稿'),
  ('12200000-0000-0000-0000-000000000002', '12100000-0000-0000-0000-000000000001', 2, '公开表达验证', '完成一次公开表达', '保存反馈'),
  ('12200000-0000-0000-0000-000000000003', '12100000-0000-0000-0000-000000000002', 1, '用户 B 阶段', '用户 B 私有阶段', '用户 B 私有证据');

update public.paths
set current_stage_id = case id
  when '12100000-0000-0000-0000-000000000001' then '12200000-0000-0000-0000-000000000001'::uuid
  else '12200000-0000-0000-0000-000000000003'::uuid
end
where id in (
  '12100000-0000-0000-0000-000000000001',
  '12100000-0000-0000-0000-000000000002'
);

insert into public.records (id, user_id, type, content, happened_at)
values
  ('12300000-0000-0000-0000-000000000001', '12000000-0000-0000-0000-000000000001', 'trace', '第一次公开分享完成了清晰的开场', '2026-07-01T08:00:00Z'),
  ('12300000-0000-0000-0000-000000000002', '12000000-0000-0000-0000-000000000001', 'trace', '第二次分享收到结构清楚的反馈', '2026-08-01T08:00:00Z'),
  ('12300000-0000-0000-0000-000000000003', '12000000-0000-0000-0000-000000000001', 'achievement', '完成第一次公开主题分享', '2026-08-02T08:00:00Z'),
  ('12300000-0000-0000-0000-000000000004', '12000000-0000-0000-0000-000000000002', 'trace', '用户 B 私有足迹', '2026-08-03T08:00:00Z');

insert into public.progression_events (
  id, user_id, path_id, from_stage_id, target_stage_id, reason, happened_at
)
values (
  '12400000-0000-0000-0000-000000000001',
  '12000000-0000-0000-0000-000000000001',
  '12100000-0000-0000-0000-000000000001',
  '12200000-0000-0000-0000-000000000001',
  '12200000-0000-0000-0000-000000000002',
  '两次真实表达已经形成可复查证据',
  '2026-08-04T08:00:00Z'
);

insert into public.path_route_versions (
  id, user_id, path_id, version_number, source, reason, snapshot
)
values (
  '12500000-0000-0000-0000-000000000001',
  '12000000-0000-0000-0000-000000000001',
  '12100000-0000-0000-0000-000000000001',
  1,
  'replanning',
  '保留表达路线基线',
  '{"title":"表达之径","goal":"稳定完成公开表达","currentStagePosition":1,"stages":[{"position":1,"title":"整理表达结构"}]}'::jsonb
);

select has_table('public', 'profile_items', 'Profile items table exists');
select has_table('public', 'profile_item_sources', 'Profile item sources table exists');
select has_table('public', 'profile_inference_reviews', 'Profile inference reviews table exists');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.profile_items), 0::bigint, 'Anonymous users cannot read Profile items');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '12000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$ select public.create_profile_fact('preference', '我偏好用公开反馈改进表达', '表达反馈偏好', '2026-06-01T08:00:00Z') $$,
  'Owner can create an explicit user fact'
);
select is(
  (select classification from public.profile_items where statement = '我偏好用公开反馈改进表达'),
  'user_fact',
  'Explicit facts keep the user_fact classification'
);
select is(
  (select adoption_status from public.profile_items where statement = '我偏好用公开反馈改进表达'),
  'adopted',
  'Explicit facts are adopted immediately'
);
select is(
  (select count(*) from public.profile_item_sources s join public.profile_items i on i.id = s.profile_item_id where i.statement = '我偏好用公开反馈改进表达' and s.profile_id = '12000000-0000-0000-0000-000000000001'),
  1::bigint,
  'Explicit facts retain the user declaration source'
);

select lives_ok(
  $$ select public.create_profile_inference(
    'skill', '公开表达可能正在变得更清晰', '公开表达清晰度', 'uncertain_inference',
    '[{"type":"record","id":"12300000-0000-0000-0000-000000000001"}]'::jsonb
  ) $$,
  'One owned source can create an uncertain inference'
);
select is(
  (select adoption_status from public.profile_items where statement = '公开表达可能正在变得更清晰'),
  'pending',
  'AI inferences always begin pending'
);
select is(
  (select count(*) from public.profile_item_sources s join public.profile_items i on i.id = s.profile_item_id where i.statement = '公开表达可能正在变得更清晰'),
  1::bigint,
  'Uncertain inference retains its exact source'
);

select throws_ok(
  $$ select public.create_profile_inference(
    'skill', '公开表达已经稳定提升', '公开表达稳定性', 'evidence_inference',
    '[{"type":"record","id":"12300000-0000-0000-0000-000000000001"}]'::jsonb
  ) $$,
  '23514', null, 'Evidence inference requires at least two sources'
);

select lives_ok(
  $$ select public.create_profile_inference(
    'skill', '多次记录支持表达结构正在改善', '表达结构改善', 'evidence_inference',
    '[{"type":"record","id":"12300000-0000-0000-0000-000000000001"},{"type":"record","id":"12300000-0000-0000-0000-000000000002"}]'::jsonb
  ) $$,
  'Two owned sources can create an evidence inference'
);
select is(
  (select count(*) from public.profile_item_sources s join public.profile_items i on i.id = s.profile_item_id where i.statement = '多次记录支持表达结构正在改善'),
  2::bigint,
  'Evidence inference retains both sources'
);
select throws_ok(
  $$ select public.create_profile_inference(
    'skill', '越权推断', '越权主题', 'uncertain_inference',
    '[{"type":"record","id":"12300000-0000-0000-0000-000000000004"}]'::jsonb
  ) $$,
  '42501', null, 'Cross-user sources are rejected'
);

select lives_ok(
  $$ select public.create_profile_inference(
    'experience', '这次进境可能是表达转折点', '表达进境转折', 'uncertain_inference',
    '[{"type":"progression_event","id":"12400000-0000-0000-0000-000000000001"}]'::jsonb
  ) $$,
  'Owned progression events can be inference sources'
);
select lives_ok(
  $$ select public.create_profile_inference(
    'active_path', '当前路线版本强调表达结构', '表达路线版本', 'uncertain_inference',
    '[{"type":"route_version","id":"12500000-0000-0000-0000-000000000001"}]'::jsonb
  ) $$,
  'Owned route versions can be inference sources'
);

select lives_ok(
  $$ select public.create_profile_inferences('[
    {"category":"interest","statement":"可能愿意持续公开分享","normalizedTopic":"公开分享兴趣","classification":"uncertain_inference","sources":[{"type":"record","id":"12300000-0000-0000-0000-000000000001"}]},
    {"category":"skill","statement":"两次记录共同支持表达结构改善","normalizedTopic":"批量表达结构","classification":"evidence_inference","sources":[{"type":"record","id":"12300000-0000-0000-0000-000000000001"},{"type":"record","id":"12300000-0000-0000-0000-000000000002"}]}
  ]'::jsonb) $$,
  'Validated Profile candidates are persisted in one batch'
);
select is(
  (select count(*) from public.profile_items where statement in ('可能愿意持续公开分享', '两次记录共同支持表达结构改善')),
  2::bigint,
  'A valid batch stores every candidate'
);
select throws_ok(
  $$ select public.create_profile_inferences('[
    {"category":"interest","statement":"不应部分保存的第一条","normalizedTopic":"批量回滚一","classification":"uncertain_inference","sources":[{"type":"record","id":"12300000-0000-0000-0000-000000000001"}]},
    {"category":"interest","statement":"越权批量第二条","normalizedTopic":"批量回滚二","classification":"uncertain_inference","sources":[{"type":"record","id":"12300000-0000-0000-0000-000000000004"}]}
  ]'::jsonb) $$,
  '42501', null, 'A batch with a cross-user source is rejected'
);
select is(
  (select count(*) from public.profile_items where statement = '不应部分保存的第一条'),
  0::bigint,
  'A failed batch rolls back earlier candidates'
);

select lives_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '多次记录支持表达结构正在改善'),
    'confirm', null,
    (select updated_at from public.profile_items where statement = '多次记录支持表达结构正在改善')
  ) $$,
  'Owner can confirm a pending evidence inference'
);
select is(
  (select adoption_status from public.profile_items where statement = '多次记录支持表达结构正在改善'),
  'adopted',
  'Confirmed inference becomes adopted'
);
select is(
  (select count(*) from public.profile_inference_reviews r join public.profile_items i on i.id = r.profile_item_id where i.statement = '多次记录支持表达结构正在改善'),
  1::bigint,
  'Confirmation appends one review record'
);

select lives_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '公开表达可能正在变得更清晰'),
    'reject', null,
    (select updated_at from public.profile_items where statement = '公开表达可能正在变得更清晰')
  ) $$,
  'Owner can reject a pending inference'
);
select is(
  (select adoption_status from public.profile_items where statement = '公开表达可能正在变得更清晰'),
  'rejected',
  'Rejected inference is no longer adopted'
);
select is(
  (select count(*) from public.profile_item_sources s join public.profile_items i on i.id = s.profile_item_id where i.statement = '公开表达可能正在变得更清晰'),
  1::bigint,
  'Rejecting an inference preserves its source'
);
select is(
  (select decision from public.profile_inference_reviews r join public.profile_items i on i.id = r.profile_item_id where i.statement = '公开表达可能正在变得更清晰'),
  'reject',
  'Rejection remains in review history'
);

select lives_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '这次进境可能是表达转折点'),
    'correct', '这次进境是我开始公开表达验证的时间点',
    (select updated_at from public.profile_items where statement = '这次进境可能是表达转折点')
  ) $$,
  'Owner can correct a pending inference'
);
select is(
  (select adoption_status from public.profile_items where statement = '这次进境可能是表达转折点'),
  'corrected',
  'Corrected inference remains as historical content'
);
select is(
  (select classification from public.profile_items where statement = '这次进境是我开始公开表达验证的时间点'),
  'user_fact',
  'Correction creates a new authoritative user fact'
);
select is(
  (select count(*) from public.profile_items newer join public.profile_items older on newer.supersedes_item_id = older.id where older.statement = '这次进境可能是表达转折点' and newer.statement = '这次进境是我开始公开表达验证的时间点'),
  1::bigint,
  'Corrected fact points to the old inference'
);
select is(
  (select decision from public.profile_inference_reviews r join public.profile_items i on i.id = r.profile_item_id where i.statement = '这次进境可能是表达转折点'),
  'correct',
  'Correction remains in review history'
);

select throws_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '当前路线版本强调表达结构'),
    'confirm', null, '2000-01-01T00:00:00Z'
  ) $$,
  '40001', null, 'A stale review cannot overwrite current state'
);
select throws_ok(
  $$ insert into public.profile_items (user_id, category, statement, normalized_topic, classification, adoption_status, evidence_status, created_by)
     values ('12000000-0000-0000-0000-000000000001', 'skill', '绕过函数', '绕过函数', 'user_fact', 'adopted', 'supported', 'user') $$,
  '42501', null, 'Authenticated users cannot bypass Profile creation functions'
);
select lives_ok(
  $$ update public.profile_items set adoption_status = 'adopted' where statement = '当前路线版本强调表达结构' $$,
  'A direct update is safely filtered by RLS'
);
select is(
  (select adoption_status from public.profile_items where statement = '当前路线版本强调表达结构'),
  'pending',
  'Authenticated users cannot bypass review history with direct updates'
);

select lives_ok($$ select public.sync_profile_facts() $$, 'Owner can synchronize deterministic user facts');
select is(
  (select count(*) from public.profile_items where category = 'life_stage' and statement = '人生阶段：职业转型期' and classification = 'user_fact'),
  1::bigint,
  'Life stage is projected as an explicit fact'
);
select is(
  (select count(*) from public.profile_items where category = 'active_path' and statement = '正在走「表达之径」' and classification = 'user_fact'),
  1::bigint,
  'Active Path is projected without inventing capability'
);
select is(
  (select count(*) from public.profile_items where category = 'achievement' and statement = '完成第一次公开主题分享' and classification = 'user_fact'),
  1::bigint,
  'Explicit achievement record is projected as a fact'
);
select is(
  (select count(*) from public.profile_items where category = 'skill' and created_by = 'system_projection'),
  0::bigint,
  'Trace activity is never projected into a stable skill'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '12000000-0000-0000-0000-000000000002', true);
select lives_ok(
  $$ select public.create_profile_fact('preference', '用户 B 私有偏好', '用户 B 偏好', now()) $$,
  'User B can create their own private fact'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '12000000-0000-0000-0000-000000000001', true);
select is(
  (select count(*) from public.profile_items where user_id = '12000000-0000-0000-0000-000000000002'),
  0::bigint,
  'User A cannot read User B Profile items'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '12000000-0000-0000-0000-000000000002', true);
select throws_ok(
  $$ select public.review_profile_inference(
    (select id from public.profile_items where statement = '当前路线版本强调表达结构'),
    'confirm', null, now()
  ) $$,
  '42501', null, 'User B cannot review User A inference'
);

reset role;
delete from public.records
where id in (
  '12300000-0000-0000-0000-000000000001',
  '12300000-0000-0000-0000-000000000002'
);
select is(
  (select count(*) from public.profile_item_sources s join public.profile_items i on i.id = s.profile_item_id where i.statement = '多次记录支持表达结构正在改善'),
  0::bigint,
  'Deleting records removes their live source references'
);
select is(
  (select evidence_status from public.profile_items where statement = '多次记录支持表达结构正在改善'),
  'missing',
  'Inference with no remaining source is marked missing'
);
select is(
  (select evidence_status from public.profile_items where statement = '公开表达可能正在变得更清晰'),
  'missing',
  'Rejected inference also records that its source was deleted'
);

delete from auth.users where id = '12000000-0000-0000-0000-000000000002';
select is(
  (select count(*) from public.profile_items where user_id = '12000000-0000-0000-0000-000000000002'),
  0::bigint,
  'Deleting an account cascades all of its Profile items'
);

select * from finish();
rollback;
