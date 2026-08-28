"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";

import { recordCreateSchema } from "./schema";
import type { RecordType } from "./types";

export type RecordFormValues = {
  type: RecordType;
  content: string;
  happenedAt: string;
  pathIds: string[];
};

export type RecordActionResult =
  | { ok: true }
  | {
      ok: false;
      formError?: string;
      fieldErrors: Record<string, string[]>;
      values: RecordFormValues;
    };

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createRecord(formData: FormData): Promise<RecordActionResult> {
  const values: RecordFormValues = {
    type: stringValue(formData, "type") as RecordType,
    content: stringValue(formData, "content"),
    happenedAt: stringValue(formData, "happenedAt"),
    pathIds: formData
      .getAll("pathIds")
      .map((value) => (typeof value === "string" ? value : "")),
  };
  const parsed = recordCreateSchema.safeParse(values);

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
  const { error } = await supabase.rpc("create_record", {
    p_type: parsed.data.type,
    p_content: parsed.data.content,
    p_happened_at: parsed.data.happenedAt,
    p_path_ids: parsed.data.pathIds,
  });

  if (error) {
    return {
      ok: false,
      formError: "保存记录失败，请确认关联的 Path 后重试。",
      fieldErrors: {},
      values,
    };
  }

  revalidatePath("/now");
  revalidatePath("/life");
  revalidatePath("/paths");
  return { ok: true };
}
