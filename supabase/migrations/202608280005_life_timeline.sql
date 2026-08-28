create function public.list_life_events(p_filter text)
returns table (
  id uuid,
  event_kind text,
  content text,
  happened_at timestamptz,
  created_at timestamptz,
  path_tags jsonb,
  target_stage_title text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with record_events as (
    select
      records.id,
      records.type as event_kind,
      records.content,
      records.happened_at,
      records.created_at,
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('id', paths.id, 'title', paths.title)
            order by paths.title, paths.id
          )
          from public.record_path_relations
          join public.paths on paths.id = record_path_relations.path_id
          where record_path_relations.record_id = records.id
        ),
        '[]'::jsonb
      ) as path_tags,
      null::text as target_stage_title
    from public.records
    where records.type in ('milestone', 'belief', 'correction', 'achievement')
  ),
  progression_events_normalized as (
    select
      progression_events.id,
      'progression'::text as event_kind,
      progression_events.reason as content,
      progression_events.happened_at,
      progression_events.created_at,
      jsonb_build_array(
        jsonb_build_object('id', paths.id, 'title', paths.title)
      ) as path_tags,
      path_stages.title as target_stage_title
    from public.progression_events
    join public.paths on paths.id = progression_events.path_id
    join public.path_stages on path_stages.id = progression_events.target_stage_id
  ),
  all_events as (
    select * from record_events
    union all
    select * from progression_events_normalized
  )
  select
    all_events.id,
    all_events.event_kind,
    all_events.content,
    all_events.happened_at,
    all_events.created_at,
    all_events.path_tags,
    all_events.target_stage_title
  from all_events
  where p_filter = 'all' or all_events.event_kind = p_filter
  order by all_events.happened_at desc, all_events.created_at desc, all_events.id desc;
$$;

grant execute on function public.list_life_events(text) to authenticated;
