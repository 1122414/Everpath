import { createServerClient } from "@/lib/supabase/server";

import type { LifeRecord, RecordType } from "./types";

type RecordRow = {
  id: string;
  type: string;
  content: string;
  happened_at: string;
  created_at: string;
  record_path_relations: Array<{
    path_id: string;
    paths: { id: string; title: string } | null;
  }>;
};

export async function listRecentRecordsForCurrentUser(limit = 8): Promise<LifeRecord[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("records")
    .select(
      "id,type,content,happened_at,created_at,record_path_relations(path_id,paths!record_path_relations_path_id_fkey(id,title))",
    )
    .order("happened_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error("无法读取人生记录");

  return ((data ?? []) as unknown as RecordRow[]).map((row) => ({
    id: row.id,
    type: row.type as RecordType,
    content: row.content,
    happenedAt: row.happened_at,
    createdAt: row.created_at,
    paths: row.record_path_relations.flatMap((relation) =>
      relation.paths ? [relation.paths] : [],
    ),
  }));
}
