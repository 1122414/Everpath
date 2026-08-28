begin;

create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  'a0000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'templates-a@example.test', '', '{}', '{}', now(), now()
);

select has_table('public', 'path_templates', 'Official Path templates table exists');
select has_column('public', 'paths', 'template_key', 'Paths pin their template key');
select has_column('public', 'paths', 'template_version', 'Paths pin their template version');

set local role anon;
select is((select count(*) from public.path_templates), 3::bigint, 'Anonymous users can read exactly three official templates');
select is((select count(*) from public.path_templates where is_active), 3::bigint, 'All seeded templates are active');
select is((select count(*) from public.path_templates where source = 'Everpath 官方'), 3::bigint, 'Every seeded template has a stable official source');
select is((select count(distinct type) from public.path_templates), 2::bigint, 'The catalog covers skill and cultivation Paths');
select is((select count(distinct stages) from public.path_templates), 3::bigint, 'Every official template has a different stage route');
select results_eq(
  $$ select key from public.path_templates order by key $$,
  $$ values ('guitar-foundations'::text), ('practical-web-programming'::text), ('smaller-starts'::text) $$,
  'The catalog exposes the three required stable keys'
);
select is((select count(*) from public.path_templates where version = 1), 3::bigint, 'Every initial template is version one');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true);

select throws_ok(
  $$ insert into public.path_templates (key, version, source, title, type, goal, summary, stages, stall_categories, resource_categories)
     values ('forged', 1, '伪造', '伪造模板', 'skill', '伪造目标', '伪造', '[]'::jsonb, '{}', '{}') $$,
  '42501', null, 'Authenticated users cannot insert official templates'
);
update public.path_templates
set title = '篡改标题'
where key = 'guitar-foundations';
select is((select title from public.path_templates where key = 'guitar-foundations'), '吉他入门：从节拍到完整演奏', 'Authenticated users cannot update official templates');

delete from public.path_templates
where key = 'guitar-foundations';
select is((select count(*) from public.path_templates), 3::bigint, 'Authenticated users cannot delete official templates');
select throws_ok(
  $$ select public.create_path_from_template(
       'unknown-template', 1, '未知模板 Path', 'skill', '未知目标',
       '[{"title":"阶段一","description":"一","completionCriteria":"一"},{"title":"阶段二","description":"二","completionCriteria":"二"}]'::jsonb
     ) $$,
  '22023', null, 'Unknown template keys are rejected'
);
select throws_ok(
  $$ select public.create_path_from_template(
       'guitar-foundations', 999, '过期模板 Path', 'skill', '过期目标',
       '[{"title":"阶段一","description":"一","completionCriteria":"一"},{"title":"阶段二","description":"二","completionCriteria":"二"}]'::jsonb
     ) $$,
  '22023', null, 'Unknown template versions are rejected'
);

select lives_ok(
  $$ select public.create_path_from_template(
       'guitar-foundations', 1, '我的第一条吉他路', 'creation', '完整弹奏并录下一首喜欢的歌',
       '[{"title":"我修改过的节拍阶段","description":"从慢速练习开始","completionCriteria":"保存一段稳定录音"},{"title":"流畅转换","description":"练习常用和弦","completionCriteria":"连续完成转换"},{"title":"完整演奏","description":"串联歌曲","completionCriteria":"保留完整录音"}]'::jsonb
     ) $$,
  'Owner can create an editable Path from a pinned official template'
);
select is((select count(*) from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001'), 1::bigint, 'Template creation produces one owned Path');
select is((select template_key from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001'), 'guitar-foundations', 'Created Path pins the template key');
select is((select template_version from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001'), 1, 'Created Path pins the template version');
select is((select type from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001'), 'creation', 'Template values remain editable before creation');
select is((select count(*) from public.path_stages where path_id = (select id from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001')), 3::bigint, 'All edited template stages are copied');
select is((select title from public.path_stages where path_id = (select id from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001') order by position limit 1), '我修改过的节拍阶段', 'Edited stage content is preserved');

reset role;
update public.path_templates
set title = '新版目录标题',
    stages = '[{"order":1,"title":"新版阶段一","description":"新版","completionCriteria":"新版"},{"order":2,"title":"新版阶段二","description":"新版","completionCriteria":"新版"}]'::jsonb
where key = 'guitar-foundations' and version = 1;

select is((select title from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001'), '我的第一条吉他路', 'Catalog updates never rewrite an existing Path');
select is((select title from public.path_stages where path_id = (select id from public.paths where user_id = 'a0000000-0000-0000-0000-000000000001') order by position limit 1), '我修改过的节拍阶段', 'Catalog updates never rewrite copied stages');

select * from finish();
rollback;
