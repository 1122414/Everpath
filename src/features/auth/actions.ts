"use server";

import { redirect } from "next/navigation";

import { createServerClient } from "@/lib/supabase/server";

import { credentialsSchema, onboardingSchema, safeReturnPath } from "./schema";

export type AuthFieldErrors = {
  email?: string[];
  password?: string[];
};

export type OnboardingFieldErrors = {
  nickname?: string[];
  lifeStage?: string[];
  currentSelf?: string[];
};

export type AuthActionResult = {
  ok: false;
  formError?: string;
  fieldErrors: AuthFieldErrors;
  values: { email: string };
};

export type OnboardingActionResult = {
  ok: false;
  formError?: string;
  fieldErrors: OnboardingFieldErrors;
  values: {
    nickname: string;
    lifeStage: string;
    currentSelf: string;
  };
};

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function authValues(formData: FormData) {
  return { email: stringValue(formData, "email").trim() };
}

export async function signUp(formData: FormData): Promise<AuthActionResult> {
  const values = authValues(formData);
  const parsed = credentialsSchema.safeParse({
    email: values.email,
    password: stringValue(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.auth.signUp(parsed.data);

  if (error) {
    return {
      ok: false,
      formError: "注册失败，请稍后重试。",
      fieldErrors: {},
      values,
    };
  }

  redirect("/onboarding");
}

export async function signIn(formData: FormData): Promise<AuthActionResult> {
  const values = authValues(formData);
  const parsed = credentialsSchema.safeParse({
    email: values.email,
    password: stringValue(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return {
      ok: false,
      formError: "登录失败，请检查邮箱和密码后重试。",
      fieldErrors: {},
      values,
    };
  }

  redirect(safeReturnPath(formData.get("returnTo")));
}

export async function signOut() {
  const supabase = await createServerClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function completeOnboarding(
  formData: FormData,
): Promise<OnboardingActionResult> {
  const values = {
    nickname: stringValue(formData, "nickname"),
    lifeStage: stringValue(formData, "lifeStage"),
    currentSelf: stringValue(formData, "currentSelf"),
  };
  const parsed = onboardingSchema.safeParse(values);

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    };
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      formError: "登录已过期，请重新登录。",
      fieldErrors: {},
      values,
    };
  }

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      nickname: parsed.data.nickname,
      life_stage: parsed.data.lifeStage ?? null,
      current_self: parsed.data.currentSelf ?? null,
      onboarding_completed: true,
    },
    { onConflict: "id" },
  );

  if (error) {
    return {
      ok: false,
      formError: "保存档案失败，请稍后重试。",
      fieldErrors: {},
      values,
    };
  }

  redirect("/now");
}
