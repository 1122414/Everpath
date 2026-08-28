begin;

create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'resources-a@example.test', '', '{}', '{}', now(), now()),
  ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'resources-b@example.test', '', '{}', '{}', now(), now());

insert into public.paths (id, user_id, title, type, goal)
values
  ('c1000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', '用户 A 吉他路', 'skill', '完整演奏'),
  ('c1000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002', '用户 B 编程路', 'skill', '交付应用');

insert into public.path_stages (id, path_id, position, title, description, completion_criteria)
values
  ('c2000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 1, '稳定节拍', '练习节拍', '保存录音'),
  ('c2000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000002', 1, '项目切片', '完成切片', '运行测试');

update public.paths
set current_stage_id = case id
  when 'c1000000-0000-0000-0000-000000000001' then 'c2000000-0000-0000-0000-000000000001'::uuid
  else 'c2000000-0000-0000-0000-000000000002'::uuid
end
where id in ('c1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000002');

select has_table('public', 'companion_resource_recommendations', 'Companion resource recommendations table exists');
select has_column('public', 'companion_resource_recommendations', 'url', 'Safe resource URL is stored');
select has_column('public', 'companion_resource_recommendations', 'suggested_use', 'Suggested use is stored');
select hasnt_column('public', 'companion_resource_recommendations', 'body', 'Page bodies are never persisted');
select hasnt_column('public', 'companion_resource_recommendations', 'excerpt', 'Raw excerpts are never persisted');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select is((select count(*) from public.companion_resource_recommendations), 0::bigint, 'Anonymous users cannot read resource recommendations');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$ insert into public.companion_resource_recommendations (
       user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use
     ) values (
       'c0000000-0000-0000-0000-000000000001',
       'c1000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000001',
       'musictheory.net Lessons', 'https://www.musictheory.net/lessons', 'musictheory.net',
       'music-theory', '与当前的稳定节拍阶段相关', '先选节奏与拍号课程，再做一次短练习'
     ) $$,
  'Owner can save trusted resource metadata for the current stage'
);
select is((select count(*) from public.companion_resource_recommendations), 1::bigint, 'Owner can read their saved recommendation');

select throws_ok(
  $$ insert into public.companion_resource_recommendations (user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use)
     values ('c0000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', '不安全链接', 'http://example.com', 'example', 'music-theory', '原因', '使用') $$,
  '23514', null, 'Only HTTPS resource URLs are accepted'
);
select throws_ok(
  $$ insert into public.companion_resource_recommendations (user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use)
     values ('c0000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', '', 'https://www.musictheory.net/lessons', 'musictheory.net', 'music-theory', '原因', '使用') $$,
  '23514', null, 'Resource title cannot be empty'
);
select throws_ok(
  $$ insert into public.companion_resource_recommendations (user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use)
     values ('c0000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', '资源', 'https://www.musictheory.net/lessons', 'musictheory.net', 'unknown', '原因', '使用') $$,
  '23514', null, 'Only curated resource categories are accepted'
);
select throws_ok(
  $$ insert into public.companion_resource_recommendations (user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use)
     values ('c0000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000002', '错配阶段', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'MDN', 'web-foundations', '原因', '使用') $$,
  '23514', null, 'Resource stage must belong to the same Path'
);
select throws_ok(
  $$ insert into public.companion_resource_recommendations (user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use)
     values ('c0000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-000000000002', '越权资源', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'MDN', 'web-foundations', '原因', '使用') $$,
  '42501', null, 'A user cannot save a recommendation for another owner Path'
);

reset role;
select set_config('request.jwt.claim.sub', '', true);
insert into public.companion_resource_recommendations (
  user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use
) values (
  'c0000000-0000-0000-0000-000000000002',
  'c1000000-0000-0000-0000-000000000002',
  'c2000000-0000-0000-0000-000000000002',
  'MDN Learn', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'MDN',
  'web-foundations', '与项目切片相关', '完成一个模块并应用到当前项目'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.companion_resource_recommendations), 1::bigint, 'A user sees only their own recommendations');
select lives_ok(
  $$ update public.companion_resource_recommendations set suggested_use = '先学习十分钟，再实践一次' $$,
  'Owner can update their recommendation metadata'
);
select lives_ok(
  $$ delete from public.companion_resource_recommendations $$,
  'Owner can delete their recommendation metadata'
);

reset role;
select set_config('request.jwt.claim.sub', '', true);
insert into public.companion_resource_recommendations (
  user_id, path_id, stage_id, title, url, provider, category, reason, suggested_use
) values (
  'c0000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000001',
  'c2000000-0000-0000-0000-000000000001',
  '练习资源', 'https://www.musictheory.net/exercises', 'musictheory.net',
  'guitar-practice', '与稳定节拍相关', '选择一项练习并记录结果'
);
delete from public.paths where id = 'c1000000-0000-0000-0000-000000000001';
select is((select count(*) from public.companion_resource_recommendations where path_id = 'c1000000-0000-0000-0000-000000000001'), 0::bigint, 'Deleting a Path cascades its resource recommendations');
select is((select count(*) from public.companion_resource_recommendations where path_id = 'c1000000-0000-0000-0000-000000000002'), 1::bigint, 'Deleting one Path keeps other owners recommendations');

select * from finish();
rollback;
