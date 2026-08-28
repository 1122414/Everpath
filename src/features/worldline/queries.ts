import { createServerClient } from "@/lib/supabase/server";

import { worldlineSessionSchema } from "./schema";
import type {
  WorldlineContext,
  WorldlineSession,
  WorldlineSessionDraft,
} from "./types";

type SessionRow = {
  id: string;
  preset_world: string;
  real_references: unknown;
  role: string;
  explanation: string;
  simulation: string;
  created_at: string;
};

const sessionSelect =
  "id,preset_world,real_references,role,explanation,simulation,created_at";

function mapSession(row: SessionRow): WorldlineSession {
  return worldlineSessionSchema.parse({
    id: row.id,
    presetWorld: row.preset_world,
    realReferences: row.real_references,
    role: row.role,
    explanation: row.explanation,
    simulation: row.simulation,
    createdAt: row.created_at,
  });
}

export async function getWorldlineContext(userId: string): Promise<WorldlineContext> {
  const supabase = await createServerClient();
  const [profileResult, pathResult, recordResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,life_stage,current_self")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("paths")
      .select("id,title,goal")
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(4),
    supabase
      .from("records")
      .select("id,type,content")
      .order("happened_at", { ascending: false })
      .limit(6),
  ]);

  if (
    profileResult.error ||
    !profileResult.data ||
    pathResult.error ||
    recordResult.error
  ) {
    throw new Error("无法读取 Worldline 所需档案");
  }

  return {
    profile: {
      id: profileResult.data.id,
      lifeStage: profileResult.data.life_stage,
      currentSelf: profileResult.data.current_self,
    },
    paths: (pathResult.data ?? []).map((path) => ({
      id: path.id,
      title: path.title,
      goal: path.goal,
    })),
    records: (recordResult.data ?? []).map((record) => ({
      id: record.id,
      type: record.type as WorldlineContext["records"][number]["type"],
      content: record.content,
    })),
  };
}

export async function saveWorldlineSession(
  userId: string,
  draft: WorldlineSessionDraft,
): Promise<WorldlineSession> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("worldline_sessions_lite")
    .insert({
      user_id: userId,
      preset_world: draft.presetWorld,
      real_references: draft.realReferences,
      role: draft.role,
      explanation: draft.explanation,
      simulation: draft.simulation,
    })
    .select(sessionSelect)
    .single();

  if (error || !data) throw new Error("无法保存 Worldline 会话");
  return mapSession(data as SessionRow);
}

export async function getLatestWorldlineSession(): Promise<WorldlineSession | null> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("worldline_sessions_lite")
    .select(sessionSelect)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("无法读取最近的 Worldline 会话");
  return data ? mapSession(data as SessionRow) : null;
}
