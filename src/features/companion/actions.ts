"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";

import { routePlanConfirmationSchema } from "./schemas";
import type { LearningPreference } from "./types";
import { adjustmentDecisionSchema, adjustmentProposalRequestSchema } from "./adjustment-schema";
import { buildAdjustmentDraft } from "./adjustment-domain";
import { detectRepeatedStall, tracesForCurrentStage } from "./stall";
import { getPathDetailForCurrentUser } from "@/features/paths/queries";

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

export type AdjustmentActionResult =
  | { ok: true; proposalId?: string; versionNumber?: number | null }
  | { ok: false; message: string };

export async function createAdjustmentProposal(
  formData: FormData,
): Promise<AdjustmentActionResult> {
  const parsed = adjustmentProposalRequestSchema.safeParse({
    pathId: stringValue(formData, "pathId"),
  });
  if (!parsed.success) return { ok: false, message: "无法读取这条 Path。" };

  const detail = await getPathDetailForCurrentUser(parsed.data.pathId);
  if (!detail) return { ok: false, message: "无法读取这条 Path。" };
  const insight = detectRepeatedStall(
    tracesForCurrentStage(detail.path, detail.traces, detail.progressionEvents),
  );
  if (!insight) {
    return { ok: false, message: "当前还没有足够的同类足迹来生成调整提案。" };
  }
  const draft = buildAdjustmentDraft(detail.path, insight);
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("propose_path_adjustment", {
    p_path_id: detail.path.id,
    p_category: insight.category,
    p_rationale: insight.rationale,
    p_operation: insight.operation,
    p_before_snapshot: draft.before,
    p_after_snapshot: draft.after,
    p_trace_ids: insight.evidence.map((trace) => trace.id),
  });
  if (error || typeof data !== "string") {
    return { ok: false, message: "调整提案生成失败，请稍后重试。" };
  }
  revalidatePath(`/paths/${detail.path.id}`);
  return { ok: true, proposalId: data };
}

export async function decideAdjustmentProposal(
  formData: FormData,
): Promise<AdjustmentActionResult> {
  const parsed = adjustmentDecisionSchema.safeParse({
    proposalId: stringValue(formData, "proposalId"),
    pathId: stringValue(formData, "pathId"),
    decision: stringValue(formData, "decision"),
  });
  if (!parsed.success) return { ok: false, message: "无法读取这份调整提案。" };

  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("decide_path_adjustment", {
    p_proposal_id: parsed.data.proposalId,
    p_decision: parsed.data.decision,
  });
  if (error || (parsed.data.decision === "accepted" && typeof data !== "number")) {
    return { ok: false, message: "路线已经变化，请重新生成调整提案。" };
  }
  revalidatePath(`/paths/${parsed.data.pathId}`);
  revalidatePath("/paths");
  revalidatePath("/now");
  revalidatePath("/life");
  return { ok: true, versionNumber: typeof data === "number" ? data : null };
}
