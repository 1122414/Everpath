"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";

import { profileFactFormSchema, profileReviewFormSchema } from "./schemas";

export type ProfileActionResult = { ok: true } | { ok: false; message: string };

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createProfileFact(
  formData: FormData,
): Promise<ProfileActionResult> {
  const parsed = profileFactFormSchema.safeParse({
    category: stringValue(formData, "category"),
    statement: stringValue(formData, "statement"),
    normalizedTopic: stringValue(formData, "normalizedTopic"),
    effectiveFrom: stringValue(formData, "effectiveFrom"),
  });
  if (!parsed.success) {
    return { ok: false, message: "请补全档案事实后重试。" };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("create_profile_fact", {
    p_category: parsed.data.category,
    p_statement: parsed.data.statement,
    p_normalized_topic: parsed.data.normalizedTopic,
    p_effective_from: parsed.data.effectiveFrom,
  });
  if (error) {
    return { ok: false, message: "档案事实暂时无法保存，请稍后重试。" };
  }

  revalidatePath("/now");
  return { ok: true };
}

export async function reviewProfileInference(
  formData: FormData,
): Promise<ProfileActionResult> {
  const parsed = profileReviewFormSchema.safeParse({
    itemId: stringValue(formData, "itemId"),
    decision: stringValue(formData, "decision"),
    correctedStatement: stringValue(formData, "correctedStatement"),
    expectedUpdatedAt: stringValue(formData, "expectedUpdatedAt"),
  });
  if (!parsed.success) {
    return { ok: false, message: "审阅内容不完整，请刷新后重试。" };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("review_profile_inference", {
    p_profile_item_id: parsed.data.itemId,
    p_decision: parsed.data.decision,
    p_corrected_statement:
      parsed.data.decision === "correct" ? parsed.data.correctedStatement : null,
    p_expected_updated_at: parsed.data.expectedUpdatedAt,
  });
  if (error) {
    return {
      ok: false,
      message: "档案已经变化或暂时无法保存，请刷新后重试。",
    };
  }

  revalidatePath("/now");
  return { ok: true };
}
