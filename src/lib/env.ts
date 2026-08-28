import { z } from "zod";

const optionalValue = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const publicEnvSchema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: optionalValue.pipe(z.url().optional()),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalValue,
  })
  .superRefine((value, context) => {
    const hasUrl = Boolean(value.NEXT_PUBLIC_SUPABASE_URL);
    const hasKey = Boolean(value.NEXT_PUBLIC_SUPABASE_ANON_KEY);

    if (hasUrl !== hasKey) {
      context.addIssue({
        code: "custom",
        message:
          "NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY 必须同时提供",
      });
    }
  });

export interface PublicEnv {
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export function parsePublicEnv(input: Record<string, string | undefined>): PublicEnv {
  const parsed = publicEnvSchema.parse(input);

  return {
    supabaseUrl: parsed.NEXT_PUBLIC_SUPABASE_URL ?? null,
    supabaseAnonKey: parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null,
  };
}

export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});
