"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";

import {
  CredentialEncryptionConfigError,
  encryptPersonalApiKey,
} from "./credential-crypto";
import { personalOpenAiKeySchema } from "./credential-schema";
import {
  findOpenAiCredential,
  removeOpenAiCredential,
  upsertOpenAiCredential,
  type StoredOpenAiCredential,
} from "./credential-store";
import { validateOpenAiApiKey } from "./openai-key-validator";

export type PersonalOpenAiCredentialStatus = {
  configured: boolean;
  keyHint: string | null;
  validatedAt: string | null;
  fallbackAvailable: boolean;
};

export type CredentialActionResult =
  | {
      ok: true;
      message: string;
      status: PersonalOpenAiCredentialStatus;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: { apiKey?: string[] };
    };

function fallbackAvailable() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

function publicStatus(
  credential: StoredOpenAiCredential | null,
): PersonalOpenAiCredentialStatus {
  return {
    configured: Boolean(credential),
    keyHint: credential?.keyHint ?? null,
    validatedAt: credential?.validatedAt ?? null,
    fallbackAvailable: fallbackAvailable(),
  };
}

async function authenticatedContext() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function getPersonalOpenAiCredentialStatus(): Promise<PersonalOpenAiCredentialStatus> {
  const { supabase, user } = await authenticatedContext();
  if (!user) return publicStatus(null);

  const credential = await findOpenAiCredential(supabase, user.id);
  return publicStatus(credential);
}

function validationFailureMessage(reason: "invalid" | "timeout" | "provider_error") {
  if (reason === "invalid") return "这个 API Key 无效或没有访问权限。";
  if (reason === "timeout") return "连接 OpenAI 超时了，请稍后重试。";
  return "OpenAI 暂时无法完成验证，请稍后重试。";
}

export async function savePersonalOpenAiCredential(
  formData: FormData,
): Promise<CredentialActionResult> {
  const { supabase, user } = await authenticatedContext();
  if (!user) {
    return { ok: false, message: "登录已过期，请重新登录。" };
  }

  const rawApiKey = formData.get("apiKey");
  const parsed = personalOpenAiKeySchema.safeParse({
    apiKey: typeof rawApiKey === "string" ? rawApiKey : "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "请检查 API Key。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const validation = await validateOpenAiApiKey(parsed.data.apiKey);
  if (!validation.ok) {
    return { ok: false, message: validationFailureMessage(validation.reason) };
  }

  let encrypted;
  try {
    encrypted = encryptPersonalApiKey(parsed.data.apiKey, user.id);
  } catch (error) {
    if (error instanceof CredentialEncryptionConfigError) {
      return {
        ok: false,
        message: "个人 Key 加密尚未配置，请联系部署管理员。",
      };
    }
    return { ok: false, message: "个人 Key 暂时无法安全保存。" };
  }

  const validatedAt = new Date().toISOString();
  try {
    await upsertOpenAiCredential(supabase, {
      ...encrypted,
      userId: user.id,
      provider: "openai",
      keyHint: parsed.data.apiKey.slice(-4),
      validatedAt,
    });
  } catch {
    return { ok: false, message: "个人 Key 暂时无法保存，请稍后重试。" };
  }

  const status = publicStatus({
    ...encrypted,
    userId: user.id,
    provider: "openai",
    keyHint: parsed.data.apiKey.slice(-4),
    validatedAt,
  });
  revalidatePath("/settings");
  return { ok: true, message: "个人 Key 已验证并安全保存。", status };
}

export async function deletePersonalOpenAiCredential(): Promise<CredentialActionResult> {
  const { supabase, user } = await authenticatedContext();
  if (!user) {
    return { ok: false, message: "登录已过期，请重新登录。" };
  }

  try {
    await removeOpenAiCredential(supabase, user.id);
  } catch {
    return { ok: false, message: "个人 Key 暂时无法删除，请稍后重试。" };
  }

  const status = publicStatus(null);
  revalidatePath("/settings");
  return {
    ok: true,
    message: status.fallbackAvailable
      ? "个人 Key 已删除，将使用服务器默认配置。"
      : "个人 Key 已删除，AI 当前未配置。",
    status,
  };
}
