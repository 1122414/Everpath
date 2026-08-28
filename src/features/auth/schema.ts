import { z } from "zod";

const optionalTrimmedString = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  },
  z.string().optional(),
);

export const credentialsSchema = z.object({
  email: z.string().trim().email("请输入有效的邮箱地址"),
  password: z.string().min(1, "请输入密码"),
});

export const onboardingSchema = z.object({
  nickname: z.string().trim().min(1, "请输入昵称"),
  lifeStage: optionalTrimmedString,
  currentSelf: optionalTrimmedString,
});

export function safeReturnPath(value: unknown) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/now";
}

export type Credentials = z.infer<typeof credentialsSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
