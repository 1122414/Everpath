"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createServerClient } from "@/lib/supabase/server";

import { normalizeStages } from "./domain";
import { pathCreateSchema, pathStatusUpdateSchema } from "./schema";
import type { PathType } from "./types";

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
  const { error } = await supabase.rpc("create_path_with_stages", {
    p_title: parsed.data.title,
    p_type: parsed.data.type,
    p_goal: parsed.data.goal,
    p_stages: stages.map((stage) => ({
      title: stage.title,
      description: stage.description,
      completionCriteria: stage.completionCriteria,
    })),
  });

  if (error) {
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
