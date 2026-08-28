alter table public.records drop constraint records_type_check;

alter table public.records
add constraint records_type_check
check (type in ('trace', 'milestone', 'belief', 'correction', 'achievement'));

create function public.create_record(
  p_type text,
  p_content text,
  p_happened_at timestamptz,
  p_path_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  created_record_id uuid;
  requested_path_count integer;
  owned_path_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_type not in ('trace', 'milestone', 'belief', 'correction', 'achievement') then
    raise exception 'invalid record type' using errcode = '23514';
  end if;
  if p_content is null or btrim(p_content) = '' then
    raise exception 'Record content is required' using errcode = '23514';
  end if;

  select count(distinct path_id) into requested_path_count
  from unnest(coalesce(p_path_ids, array[]::uuid[])) as requested(path_id);

  select count(*) into owned_path_count
  from public.paths
  where id in (
    select distinct path_id
    from unnest(coalesce(p_path_ids, array[]::uuid[])) as requested(path_id)
  )
    and user_id = auth.uid();

  if requested_path_count <> owned_path_count then
    raise exception 'Path ownership validation failed' using errcode = '42501';
  end if;

  insert into public.records (user_id, type, content, happened_at)
  values (auth.uid(), p_type, btrim(p_content), p_happened_at)
  returning id into created_record_id;

  insert into public.record_path_relations (record_id, path_id)
  select created_record_id, path_id
  from (
    select distinct path_id
    from unnest(coalesce(p_path_ids, array[]::uuid[])) as requested(path_id)
  ) owned_paths;

  return created_record_id;
end;
$$;

grant execute on function public.create_record(text, text, timestamptz, uuid[]) to authenticated;
