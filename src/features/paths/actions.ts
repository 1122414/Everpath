"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createServerClient } from "@/lib/supabase/server";

import { normalizeStages } from "./domain";
import {
  pathCreateSchema,
  pathStatusUpdateSchema,
  progressionCreateSchema,
  traceCreateSchema,
} from "./schema";
import type { PathType } from "./types";
import { pathTemplateReferenceSchema } from "@/features/templates/schema";

export type PathFormValues = {
  title: string;
  type: PathType;
  goal: string;
  stages: Array<{ title: string; description: string; completionCriteria: string }>;
};

export type PathActionResult = {
  ok: false;
  formError?: string;
  fieldErrors: Record<string, string[]>;
  values: PathFormValues;
};

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function stringValues(formData: FormData, key: string) {
  return formData.getAll(key).map((value) => (typeof value === "string" ? value : ""));
}

function readPathValues(formData: FormData): PathFormValues {
  const titles = stringValues(formData, "stageTitle");
  const descriptions = stringValues(formData, "stageDescription");
  const criteria = stringValues(formData, "stageCompletionCriteria");

  return {
    title: stringValue(formData, "title"),
    type: stringValue(formData, "type") as PathType,
    goal: stringValue(formData, "goal"),
    stages: titles.map((title, index) => ({
      title,
      description: descriptions[index] ?? "",
      completionCriteria: criteria[index] ?? "",
    })),
  };
}

export async function createPath(formData: FormData): Promise<PathActionResult> {
  const values = readPathValues(formData);
  const parsed = pathCreateSchema.safeParse(values);

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      ok: false,
      formError: flattened.formErrors[0],
      fieldErrors: flattened.fieldErrors as Record<string, string[]>,
      values,
    };
  }

  const supabase = await createServerClient();
  const stages = normalizeStages(parsed.data.stages);
  const templateKey = stringValue(formData, "templateKey");
  const rawTemplateVersion = stringValue(formData, "templateVersion");
  const templateReference = templateKey || rawTemplateVersion
    ? pathTemplateReferenceSchema.safeParse({
        key: templateKey,
        version: Number(rawTemplateVersion),
      })
    : null;

  if (templateReference && !templateReference.success) {
    return {
      ok: false,
      formError: "官方模板版本无效，请重新选择。",
      fieldErrors: {},
      values,
    };
  }

  const stagePayload = stages.map((stage) => ({
    title: stage.title,
    description: stage.description,
    completionCriteria: stage.completionCriteria,
  }));
  const rpcResult = templateReference
    ? await supabase.rpc("create_path_from_template", {
        p_template_key: templateReference.data.key,
        p_template_version: templateReference.data.version,
        p_title: parsed.data.title,
        p_type: parsed.data.type,
        p_goal: parsed.data.goal,
        p_stages: stagePayload,
      })
    : await supabase.rpc("create_path_with_stages", {
    p_title: parsed.data.title,
    p_type: parsed.data.type,
    p_goal: parsed.data.goal,
        p_stages: stagePayload,
      });

  if (rpcResult.error) {
    return {
      ok: false,
      formError: "创建 Path 失败，请稍后重试。",
      fieldErrors: {},
      values,
    };
  }

  revalidatePath("/paths");
  redirect("/paths");
}

export async function updatePathStatus(formData: FormData) {
  const parsed = pathStatusUpdateSchema.safeParse({
    pathId: stringValue(formData, "pathId"),
    status: stringValue(formData, "status"),
  });
  if (!parsed.success) return;

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("paths")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.pathId);

  if (!error) revalidatePath("/paths");
}

export type TraceActionResult =
  | { ok: true }
  | {
      ok: false;
      formError?: string;
      fieldErrors: Record<string, string[]>;
      values: { content: string; happenedAt: string };
    };

export async function createTrace(formData: FormData): Promise<TraceActionResult> {
  const values = {
    pathId: stringValue(formData, "pathId"),
    content: stringValue(formData, "content"),
    happenedAt: stringValue(formData, "happenedAt"),
  };
  const parsed = traceCreateSchema.safeParse(values);

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      ok: false,
      formError: flattened.formErrors[0],
      fieldErrors: flattened.fieldErrors as Record<string, string[]>,
      values: { content: values.content, happenedAt: values.happenedAt },
    };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("create_trace", {
    p_content: parsed.data.content,
    p_happened_at: parsed.data.happenedAt,
    p_path_ids: [parsed.data.pathId],
  });

  if (error) {
    return {
      ok: false,
      formError: "保存足迹失败，请稍后重试。",
      fieldErrors: {},
      values: { content: values.content, happenedAt: values.happenedAt },
    };
  }

  revalidatePath(`/paths/${parsed.data.pathId}`);
  revalidatePath("/now");
  return { ok: true };
}

export type ProgressionActionResult =
  | { ok: true }
  | {
      ok: false;
      formError?: string;
      fieldErrors: Record<string, string[]>;
      values: { reason: string; happenedAt: string; traceIds: string[] };
    };

export async function progressPath(formData: FormData): Promise<ProgressionActionResult> {
  const values = {
    pathId: stringValue(formData, "pathId"),
    targetStageId: stringValue(formData, "targetStageId"),
    reason: stringValue(formData, "reason"),
    happenedAt: stringValue(formData, "happenedAt"),
    traceIds: stringValues(formData, "traceIds"),
  };
  const parsed = progressionCreateSchema.safeParse(values);

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      ok: false,
      formError: flattened.formErrors[0],
      fieldErrors: flattened.fieldErrors as Record<string, string[]>,
      values: {
        reason: values.reason,
        happenedAt: values.happenedAt,
        traceIds: values.traceIds,
      },
    };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("progress_path", {
    p_path_id: parsed.data.pathId,
    p_target_stage_id: parsed.data.targetStageId,
    p_reason: parsed.data.reason,
    p_happened_at: parsed.data.happenedAt,
    p_trace_ids: parsed.data.traceIds,
  });

  if (error) {
    return {
      ok: false,
      formError: "进境失败，当前阶段可能已经变化，请刷新后重试。",
      fieldErrors: {},
      values: {
        reason: values.reason,
        happenedAt: values.happenedAt,
        traceIds: values.traceIds,
      },
    };
  }

  revalidatePath(`/paths/${parsed.data.pathId}`);
  revalidatePath("/paths");
  revalidatePath("/now");
  revalidatePath("/life");
  return { ok: true };
}
