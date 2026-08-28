import { createServerClient } from "@/lib/supabase/server";

import { officialPathTemplatesSchema } from "./schema";
import type { OfficialPathTemplate } from "./types";

type TemplateRow = {
  key: string;
  version: number;
  source: string;
  title: string;
  type: string;
  goal: string;
  summary: string;
  stages: unknown;
  stall_categories: unknown;
  resource_categories: unknown;
};

export async function listOfficialTemplates(): Promise<OfficialPathTemplate[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("path_templates")
    .select(
      "key,version,source,title,type,goal,summary,stages,stall_categories,resource_categories",
    )
    .eq("is_active", true)
    .order("key", { ascending: true });

  if (error) throw new Error("无法读取官方 Path 模板");

  return officialPathTemplatesSchema.parse(
    ((data ?? []) as TemplateRow[]).map((row) => ({
      key: row.key,
      version: row.version,
      source: row.source,
      title: row.title,
      type: row.type,
      goal: row.goal,
      summary: row.summary,
      stages: row.stages,
      stallCategories: row.stall_categories,
      resourceCategories: row.resource_categories,
    })),
  );
}
