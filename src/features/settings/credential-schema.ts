import { z } from "zod";

export const personalOpenAiKeySchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(8, "请输入完整的 OpenAI API Key。")
    .max(512, "API Key 过长，请检查后重试。"),
});
