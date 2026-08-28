import { createServerClient } from "@/lib/supabase/server";

import type { NextAction } from "./schemas";

export async function saveSuggestionSession(input: {
  userId: string;
  pathId: string;
  stageId: string;
  availableMinutes: number;
  contextNote: string;
  actions: NextAction[];
  evidenceRecordIds: string[];
}): Promise<string> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("companion_suggestion_sessions")
    .insert({
      user_id: input.userId,
      path_id: input.pathId,
      stage_id: input.stageId,
      available_minutes: input.availableMinutes,
      context_note: input.contextNote,
      actions: input.actions,
      evidence_record_ids: input.evidenceRecordIds,
    })
    .select("id")
    .single();

  if (error || !data?.id) throw new Error("无法保存下一步建议会话");
  return data.id;
}
