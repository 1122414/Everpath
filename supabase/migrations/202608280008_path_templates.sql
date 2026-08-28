create function public.path_template_stages_are_valid(value jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  stage jsonb;
  stage_position integer;
begin
  if jsonb_typeof(value) <> 'array'
    or jsonb_array_length(value) not between 2 and 8 then
    return false;
  end if;

  for stage, stage_position in
    select item, ordinality::integer
    from jsonb_array_elements(value) with ordinality as entries(item, ordinality)
  loop
    if jsonb_typeof(stage) <> 'object'
      or (stage - array['order', 'title', 'description', 'completionCriteria']) <> '{}'::jsonb
      or jsonb_typeof(stage -> 'order') <> 'number'
      or (stage ->> 'order')::integer <> stage_position
      or btrim(stage ->> 'title') = ''
      or btrim(stage ->> 'description') = ''
      or btrim(stage ->> 'completionCriteria') = '' then
      return false;
    end if;
  end loop;

  return (
    select count(distinct lower(btrim(item ->> 'title'))) = jsonb_array_length(value)
    from jsonb_array_elements(value) as entries(item)
  );
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$$;

create table public.path_templates (
  key text not null check (key ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  version integer not null check (version > 0),
  source text not null check (btrim(source) <> ''),
  title text not null check (btrim(title) <> ''),
  type text not null check (
    type in ('skill', 'cultivation', 'career', 'body', 'creation', 'exploration')
  ),
  goal text not null check (btrim(goal) <> ''),
  summary text not null check (btrim(summary) <> ''),
  stages jsonb not null check (public.path_template_stages_are_valid(stages)),
  stall_categories text[] not null check (cardinality(stall_categories) between 1 and 8),
  resource_categories text[] not null check (cardinality(resource_categories) between 1 and 8),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (key, version)
);

create unique index path_templates_one_active_version_idx
on public.path_templates (key)
where is_active;

create trigger path_templates_set_updated_at
before update on public.path_templates
for each row
execute function public.set_updated_at();

alter table public.path_templates enable row level security;

create policy "path_templates_read_public"
on public.path_templates for select to anon, authenticated
using (true);

grant select on table public.path_templates to anon, authenticated;

insert into public.path_templates (
  key, version, source, title, type, goal, summary, stages,
  stall_categories, resource_categories
)
values
  (
    'guitar-foundations', 1, 'Everpath 官方', '吉他入门：从节拍到完整演奏', 'skill',
    '稳定演奏一首喜欢的歌曲，并留下可回听的完整录音。',
    '适合刚开始或基础不稳的人，用节拍、和弦转换与完整演奏逐步建立反馈。',
    '[
      {"order":1,"title":"稳定节拍","description":"用节拍器建立可重复的基础节奏。","completionCriteria":"保存一段节奏连续、可回听的短录音。"},
      {"order":2,"title":"流畅转换","description":"练习常用和弦，并把转换放进短小伴奏。","completionCriteria":"连续完成一轮和弦转换，记录最容易中断的位置。"},
      {"order":3,"title":"完整演奏","description":"把歌曲段落串联成一次完整演奏。","completionCriteria":"保留一次完整演奏录音和简短复盘。"}
    ]'::jsonb,
    array['节拍不稳', '和弦转换中断', '练习难以持续'],
    array['节拍训练', '基础和弦', '歌曲练习']
  ),
  (
    'practical-web-programming', 1, 'Everpath 官方', '实战 Web 编程：从需求到上线', 'skill',
    '独立交付一个可访问、可验证、可以展示的小型 Web 应用。',
    '以真实交付为主线，把问题拆解、端到端实现和调试复盘连成一条路。',
    '[
      {"order":1,"title":"拆解可验证需求","description":"把模糊想法拆成带验收条件的小功能。","completionCriteria":"保留一份功能清单，并完成第一个可运行切片。"},
      {"order":2,"title":"交付端到端切片","description":"完成从数据或状态到界面的完整用户流程。","completionCriteria":"在本地运行核心流程，并用自动化测试覆盖一个关键行为。"},
      {"order":3,"title":"调试与公开上线","description":"根据真实症状定位问题，完成部署与基础说明。","completionCriteria":"保留修复记录、可访问链接和一次交付复盘。"}
    ]'::jsonb,
    array['需求范围失控', '调试没有线索', '只学习不交付'],
    array['Web 基础', '测试与调试', '部署与可访问性']
  ),
  (
    'smaller-starts', 1, 'Everpath 官方', '修正拖延：练习更小的开始', 'cultivation',
    '降低重要事情的启动阻力，建立可以观察和调整的开始习惯。',
    '不把拖延当作人格结论，只练习识别阻力、缩小动作并记录真实反馈。',
    '[
      {"order":1,"title":"观察启动阻力","description":"记录准备开始时出现的场景、想法和身体感受。","completionCriteria":"留下三次具体观察，不评价自己好坏。"},
      {"order":2,"title":"缩小第一个动作","description":"把任务改写成五到十五分钟内可以开始的动作。","completionCriteria":"完成三次小启动，并记录实际用时与阻力变化。"},
      {"order":3,"title":"建立恢复动作","description":"中断后使用固定的小动作重新进入任务。","completionCriteria":"保留两次中断后重新开始的真实记录。"}
    ]'::jsonb,
    array['任务过大', '害怕结果不好', '中断后难以恢复'],
    array['任务拆分', '启动仪式', '温和复盘']
  );

alter table public.paths
add column template_key text,
add column template_version integer,
add constraint paths_template_pair_check check (
  (template_key is null and template_version is null)
  or (template_key is not null and template_version is not null)
),
add constraint paths_template_version_fkey
foreign key (template_key, template_version)
references public.path_templates (key, version)
on update restrict
on delete restrict;

create function public.create_path_from_template(
  p_template_key text,
  p_template_version integer,
  p_title text,
  p_type text,
  p_goal text,
  p_stages jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  created_path_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.path_templates
    where key = p_template_key
      and version = p_template_version
      and is_active
  ) then
    raise exception 'Official Path template version not found' using errcode = '22023';
  end if;

  created_path_id := public.create_path_with_stages(
    p_title,
    p_type,
    p_goal,
    p_stages
  );

  update public.paths
  set template_key = p_template_key,
      template_version = p_template_version
  where id = created_path_id
    and user_id = auth.uid();

  return created_path_id;
end;
$$;

grant execute on function public.create_path_from_template(text, integer, text, text, text, jsonb) to authenticated;
