"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";

import { routePlanConfirmationSchema } from "./schemas";
import type { LearningPreference } from "./types";

export type ConfirmRoutePlanResult =
  | { ok: true; versionNumber: number }
  | { ok: false; message: string };

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function stringValues(formData: FormData, key: string) {
  return formData.getAll(key).map((value) => (typeof value === "string" ? value : ""));
}

export async function confirmRoutePlan(
  formData: FormData,
): Promise<ConfirmRoutePlanResult> {
  const titles = stringValues(formData, "stageTitle");
  const learningContent = stringValues(formData, "stageLearningContent");
  const practiceActions = stringValues(formData, "stagePracticeActions");
  const evidenceGuidance = stringValues(formData, "stageEvidenceGuidance");
  const parsed = routePlanConfirmationSchema.safeParse({
    pathId: stringValue(formData, "pathId"),
    title: stringValue(formData, "title"),
    goal: stringValue(formData, "goal"),
    currentStagePosition: Number(stringValue(formData, "currentStagePosition")),
    context: {
      currentLevel: stringValue(formData, "currentLevel"),
      weeklyMinutes: Number(stringValue(formData, "weeklyMinutes")),
      learningPreference: stringValue(formData, "learningPreference") as LearningPreference,
      relevantExperience: stringValue(formData, "relevantExperience"),
    },
    stages: titles.map((title, index) => ({
      title,
      learningContent: learningContent[index] ?? "",
      practiceActions: (practiceActions[index] ?? "")
        .split("\n")
        .map((value) => value.trim())
        .filter(Boolean),
      evidenceGuidance: evidenceGuidance[index] ?? "",
    })),
    reason: stringValue(formData, "reason"),
  });

  if (!parsed.success) {
    return { ok: false, message: "更新路线失败，请检查后重试。" };
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("apply_path_route_revision", {
    p_path_id: parsed.data.pathId,
    p_title: parsed.data.title,
    p_goal: parsed.data.goal,
    p_stages: parsed.data.stages.map((stage) => ({
      title: stage.title,
      learningContent: stage.learningContent,
      practiceActions: stage.practiceActions,
      evidenceGuidance: stage.evidenceGuidance,
    })),
    p_current_stage_position: parsed.data.currentStagePosition,
    p_context: parsed.data.context,
    p_reason: parsed.data.reason,
    p_source: "replanning",
  });

  if (error || typeof data !== "number") {
    return { ok: false, message: "更新路线失败，请检查后重试。" };
  }

  revalidatePath(`/paths/${parsed.data.pathId}`);
  revalidatePath("/paths");
  revalidatePath("/now");
  revalidatePath("/life");
  return { ok: true, versionNumber: data };
}
