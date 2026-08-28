import { createServerClient } from "@/lib/supabase/server";

import type { LifeEvent, LifeEventKind, LifeFilter } from "./types";

type LifeEventRow = {
  id: string;
  event_kind: string;
  content: string;
  happened_at: string;
  created_at: string;
  path_tags: Array<{ id: string; title: string }>;
  target_stage_title: string | null;
};

export function groupLifeEventsByYear(events: LifeEvent[], timeZone: string) {
  const grouped = new Map<string, LifeEvent[]>();
  for (const event of events) {
    const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone }).format(
      new Date(event.happenedAt),
    );
    grouped.set(year, [...(grouped.get(year) ?? []), event]);
  }
  return [...grouped.entries()].map(([year, yearEvents]) => ({ year, events: yearEvents }));
}

export async function listLifeEvents({
  type = "all",
  cursor,
}: {
  type?: LifeFilter;
  cursor?: string;
}): Promise<LifeEvent[]> {
  const supabase = await createServerClient();
  let query = supabase.rpc("list_life_events", { p_filter: type });
  if (cursor) query = query.lt("happened_at", cursor);
  const { data, error } = await query.limit(50);
  if (error) throw new Error("读取时间轴失败");

  return ((data ?? []) as unknown as LifeEventRow[]).map((row) => ({
    id: row.id,
    kind: row.event_kind as LifeEventKind,
    content: row.content,
    happenedAt: row.happened_at,
    createdAt: row.created_at,
    pathTags: row.path_tags,
    targetStageTitle: row.target_stage_title,
  }));
}
