import { beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";

import { signIn } from "./actions";
import { credentialsSchema, onboardingSchema } from "./schema";

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

describe("认证与基础档案", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("为无效邮箱和空密码返回字段错误", () => {
    const result = credentialsSchema.safeParse({
      email: "not-an-email",
      password: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.email).toBeDefined();
      expect(errors.password).toBeDefined();
    }
  });

  it("允许省略人生阶段和现在的我", () => {
    const result = onboardingSchema.safeParse({
      nickname: "  行路人  ",
      lifeStage: "",
      currentSelf: "",
    });

    expect(result).toEqual({
      success: true,
      data: {
        nickname: "行路人",
        lifeStage: undefined,
        currentSelf: undefined,
      },
    });
  });

  it("要求填写去除首尾空白后的昵称", () => {
    const result = onboardingSchema.safeParse({
      nickname: "   ",
      lifeStage: "",
      currentSelf: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.nickname).toBeDefined();
    }
  });

  it("登录供应商失败时保留邮箱但绝不返回密码", async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: null, session: null },
          error: new Error("provider details must stay private"),
        }),
      },
    } as never);

    const formData = new FormData();
    formData.set("email", "person@example.com");
    formData.set("password", "super-secret-password");

    const result = await signIn(formData);

    expect(result).toEqual({
      ok: false,
      formError: "登录失败，请检查邮箱和密码后重试。",
      fieldErrors: {},
      values: { email: "person@example.com" },
    });
    expect(result.values).not.toHaveProperty("password");
  });
});
