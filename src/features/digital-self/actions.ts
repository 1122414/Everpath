"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";

import {
  appendBeliefVersionFormSchema,
  beliefSuggestionDecisionFormSchema,
  createBeliefTopicFormSchema,
} from "./belief-schema";
import { lifeRelationReviewFormSchema } from "./relation-schema";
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

export async function createBeliefTopic(
  formData: FormData,
): Promise<ProfileActionResult> {
  const parsed = createBeliefTopicFormSchema.safeParse({
    title: stringValue(formData, "title"),
    normalizedTopic: stringValue(formData, "normalizedTopic"),
    content: stringValue(formData, "content"),
    effectiveFrom: stringValue(formData, "effectiveFrom"),
    recordId: stringValue(formData, "recordId"),
  });
  if (!parsed.success) {
    return { ok: false, message: "请补全信念主题后重试。" };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("create_belief_topic", {
    p_title: parsed.data.title,
    p_normalized_topic: parsed.data.normalizedTopic,
    p_content: parsed.data.content,
    p_effective_from: parsed.data.effectiveFrom,
    p_record_id: parsed.data.recordId || null,
  });
  if (error) {
    return { ok: false, message: "信念主题暂时无法保存，请稍后重试。" };
  }
  revalidatePath("/now");
  return { ok: true };
}

export async function appendBeliefVersion(
  formData: FormData,
): Promise<ProfileActionResult> {
  const parsed = appendBeliefVersionFormSchema.safeParse({
    topicId: stringValue(formData, "topicId"),
    content: stringValue(formData, "content"),
    effectiveFrom: stringValue(formData, "effectiveFrom"),
    recordId: stringValue(formData, "recordId"),
  });
  if (!parsed.success) {
    return { ok: false, message: "请补全新的信念版本后重试。" };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("append_belief_version", {
    p_topic_id: parsed.data.topicId,
    p_content: parsed.data.content,
    p_effective_from: parsed.data.effectiveFrom,
    p_record_id: parsed.data.recordId || null,
  });
  if (error) {
    return { ok: false, message: "信念版本暂时无法保存，请检查日期后重试。" };
  }
  revalidatePath("/now");
  return { ok: true };
}

export async function decideBeliefTopicSuggestion(
  formData: FormData,
): Promise<ProfileActionResult> {
  const parsed = beliefSuggestionDecisionFormSchema.safeParse({
    suggestionId: stringValue(formData, "suggestionId"),
    decision: stringValue(formData, "decision"),
  });
  if (!parsed.success) {
    return { ok: false, message: "请选择同一主题或分开保留。" };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("decide_belief_topic_suggestion", {
    p_suggestion_id: parsed.data.suggestionId,
    p_decision: parsed.data.decision,
  });
  if (error) {
    return { ok: false, message: "信念主题决定暂时无法保存，请稍后重试。" };
  }
  revalidatePath("/now");
  return { ok: true };
}

export async function reviewLifeRelation(formData: FormData): Promise<ProfileActionResult> {
  const parsed = lifeRelationReviewFormSchema.safeParse({
    relationId: stringValue(formData, "relationId"),
    decision: stringValue(formData, "decision"),
    correctedRelationType: stringValue(formData, "correctedRelationType"),
    correctedStatement: stringValue(formData, "correctedStatement"),
    expectedUpdatedAt: stringValue(formData, "expectedUpdatedAt"),
  });
  if (!parsed.success) return { ok: false, message: "请补全人生关系审阅内容。" };
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("review_life_relation", {
    p_relation_id: parsed.data.relationId,
    p_decision: parsed.data.decision,
    p_corrected_relation_type: parsed.data.decision === "correct" ? parsed.data.correctedRelationType : null,
    p_corrected_statement: parsed.data.decision === "correct" ? parsed.data.correctedStatement : null,
    p_expected_updated_at: parsed.data.expectedUpdatedAt,
  });
  if (error) return { ok: false, message: "关系已经变化或暂时无法保存，请刷新后重试。" };
  revalidatePath("/now");
  return { ok: true };
}
