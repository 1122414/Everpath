import { publicEnv, type PublicEnv } from "@/lib/env";

export interface SupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export function isSupabaseConfigured(env: PublicEnv = publicEnv): env is SupabaseConfig {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function requireSupabaseConfig(env: PublicEnv = publicEnv): SupabaseConfig {
  if (!isSupabaseConfigured(env)) {
    throw new Error(
      "Supabase 尚未配置。请同时设置 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY。",
    );
  }

  return env;
}
