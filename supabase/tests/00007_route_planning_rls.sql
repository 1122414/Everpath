begin;

create extension if not exists pgtap with schema extensions;
select plan(25);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('90000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'planning-a@example.test', '', '{}', '{}', now(), now()),
  ('90000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'planning-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values
  ('91000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', '吉他之径', 'skill', '能完整演奏三首歌'),
  ('91000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000002', '用户 B 编程径', 'career', '独立交付应用');

insert into public.path_stages (id, path_id, position, title, description, completion_criteria)
values
  ('92000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', 1, '基础节奏', '练习稳定节拍', '连续完成两次练习'),
  ('92000000-0000-0000-0000-000000000002', '91000000-0000-0000-0000-000000000001', 2, '完整演奏', '完成一首歌曲', '保留录音'),
  ('92000000-0000-0000-0000-000000000003', '91000000-0000-0000-0000-000000000002', 1, '编程基础', '建立基础', '完成练习');

update public.paths
set current_stage_id = case id
  when '91000000-0000-0000-0000-000000000001' then '92000000-0000-0000-0000-000000000001'::uuid
  else '92000000-0000-0000-0000-000000000003'::uuid
end
where id in (
  '91000000-0000-0000-0000-000000000001',
  '91000000-0000-0000-0000-000000000002'
);

select has_table('public', 'path_planning_contexts', 'Planning contexts table exists');
select has_table('public', 'path_route_versions', 'Route versions table exists');
select has_column('public', 'path_stages', 'is_active', 'Stages identify the active route');
select has_column('public', 'path_stages', 'route_revision', 'Stages identify their route revision');
select has_column('public', 'path_stages', 'practice_actions', 'Stages preserve structured practice actions');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.path_planning_contexts), 0::bigint, 'Anonymous users cannot read planning contexts');
select is((select count(*) from public.path_route_versions), 0::bigint, 'Anonymous users cannot read route versions');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000001', true);

select throws_ok(
  $$
    insert into public.path_planning_contexts (
      user_id, path_id, current_level, weekly_minutes, learning_preference, relevant_experience
    ) values (
      '90000000-0000-0000-0000-000000000001',
      '91000000-0000-0000-0000-000000000002',
      '越权', 120, 'mixed', '越权'
    )
  $$,
  '42501', null, 'User A cannot attach context to User B Path'
);

select throws_ok(
  $$
    select public.apply_path_route_revision(
      '91000000-0000-0000-0000-000000000002',
      '越权路线',
      '越权目标',
      '[{"title":"越权一","learningContent":"越权","practiceActions":["越权"],"evidenceGuidance":"越权"},{"title":"越权二","learningContent":"越权","practiceActions":["越权"],"evidenceGuidance":"越权"}]'::jsonb,
      1,
      '{"currentLevel":"越权","weeklyMinutes":120,"learningPreference":"mixed","relevantExperience":"越权"}'::jsonb,
      '越权',
      'replanning'
    )
  $$,
  '42501', null, 'User A cannot revise User B Path'
);

select lives_ok(
  $$
    select public.apply_path_route_revision(
      '91000000-0000-0000-0000-000000000001',
      '个性化吉他之径',
      '能稳定演奏并保留录音',
      '[{"title":"稳定节拍","learningContent":"跟随节拍器完成基础节奏","practiceActions":["完成 20 分钟节拍练习"],"evidenceGuidance":"保留一次无中断录音"},{"title":"和弦转换","learningContent":"练习三个常用和弦","practiceActions":["完成两轮慢速转换","录制一次转换练习"],"evidenceGuidance":"录音中转换保持连续"},{"title":"完整演奏","learningContent":"串联歌曲结构","practiceActions":["完整演奏一首歌"],"evidenceGuidance":"保存一次完整录音"}]'::jsonb,
      1,
      '{"currentLevel":"会两个和弦","weeklyMinutes":180,"learningPreference":"practice","relevantExperience":"有节拍器练习经验"}'::jsonb,
      '根据当前水平重新规划',
      'replanning'
    )
  $$,
  'Owner can atomically confirm a route revision'
);

select is(
  (select count(*) from public.path_stages where path_id = '91000000-0000-0000-0000-000000000001' and is_active),
  3::bigint,
  'Confirmed revision has three active stages'
);

select is(
  (select count(*) from public.path_stages where path_id = '91000000-0000-0000-0000-000000000001' and not is_active),
  2::bigint,
  'Previous route stages remain archived'
);

select is(
  (select count(*) from public.path_route_versions where path_id = '91000000-0000-0000-0000-000000000001'),
  2::bigint,
  'First confirmation stores the old and new route versions'
);

select is(
  (select version_number from public.path_route_versions where path_id = '91000000-0000-0000-0000-000000000001' order by version_number desc limit 1),
  2,
  'Latest confirmed route is version two'
);

select is(
  (select title from public.path_stages where id = (select current_stage_id from public.paths where id = '91000000-0000-0000-0000-000000000001')),
  '稳定节拍',
  'Confirmed current-stage position maps to the new route'
);

select is(
  (select weekly_minutes from public.path_planning_contexts where path_id = '91000000-0000-0000-0000-000000000001'),
  180,
  'Confirmed planning context is saved'
);

select is(
  (select practice_actions from public.path_stages where path_id = '91000000-0000-0000-0000-000000000001' and is_active order by position limit 1),
  '["完成 20 分钟节拍练习"]'::jsonb,
  'Structured practice actions are preserved'
);

select throws_ok(
  $$
    select public.apply_path_route_revision(
      '91000000-0000-0000-0000-000000000001',
      '重复阶段',
      '应当回滚',
      '[{"title":"相同","learningContent":"一","practiceActions":["一"],"evidenceGuidance":"一"},{"title":"相同","learningContent":"二","practiceActions":["二"],"evidenceGuidance":"二"}]'::jsonb,
      1,
      '{"currentLevel":"当前","weeklyMinutes":180,"learningPreference":"mixed","relevantExperience":"经验"}'::jsonb,
      '非法重复',
      'replanning'
    )
  $$,
  '23514', null, 'Duplicate stage titles reject the whole revision'
);

select is(
  (select count(*) from public.path_route_versions where path_id = '91000000-0000-0000-0000-000000000001'),
  2::bigint,
  'Invalid revision does not append history'
);

select is(
  (select count(*) from public.path_stages where path_id = '91000000-0000-0000-0000-000000000001' and is_active),
  3::bigint,
  'Invalid revision leaves the active route unchanged'
);

select throws_ok(
  $$
    select public.apply_path_route_revision(
      '91000000-0000-0000-0000-000000000001',
      '非法上下文',
      '应当回滚',
      '[{"title":"合法一","learningContent":"一","practiceActions":["一"],"evidenceGuidance":"一"},{"title":"合法二","learningContent":"二","practiceActions":["二"],"evidenceGuidance":"二"}]'::jsonb,
      1,
      '{"currentLevel":"当前","weeklyMinutes":10,"learningPreference":"mixed","relevantExperience":"经验"}'::jsonb,
      '非法时间',
      'replanning'
    )
  $$,
  '23514', null, 'Weekly minutes below the accepted range are rejected'
);

reset role;
insert into public.path_planning_contexts (
  user_id, path_id, current_level, weekly_minutes, learning_preference, relevant_experience
) values (
  '90000000-0000-0000-0000-000000000002',
  '91000000-0000-0000-0000-000000000002',
  '用户 B 水平', 240, 'project', '用户 B 经验'
);
insert into public.path_route_versions (
  user_id, path_id, version_number, source, reason, snapshot, planning_context
) values (
  '90000000-0000-0000-0000-000000000002',
  '91000000-0000-0000-0000-000000000002',
  1, 'replanning', '用户 B 版本',
  '{"title":"用户 B 编程径","goal":"独立交付应用","currentStagePosition":1,"stages":[{"title":"编程基础","learningContent":"建立基础","practiceActions":[],"evidenceGuidance":"完成练习"}]}'::jsonb,
  '{"currentLevel":"用户 B 水平","weeklyMinutes":240,"learningPreference":"project","relevantExperience":"用户 B 经验"}'::jsonb
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.path_planning_contexts), 1::bigint, 'User A sees only their own planning context');
select is((select count(*) from public.path_route_versions), 2::bigint, 'User A sees only their own route versions');

reset role;
delete from public.paths where id = '91000000-0000-0000-0000-000000000001';
select is(
  (select count(*) from public.path_planning_contexts where path_id = '91000000-0000-0000-0000-000000000001'),
  0::bigint,
  'Deleting a Path removes its planning context'
);
select is(
  (select count(*) from public.path_route_versions where path_id = '91000000-0000-0000-0000-000000000001'),
  0::bigint,
  'Deleting a Path removes its route versions'
);

select * from finish();
rollback;
