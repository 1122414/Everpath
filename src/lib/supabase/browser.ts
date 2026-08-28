import { createBrowserClient as createSupabaseBrowserClient } from "@supabase/ssr";

import { requireSupabaseConfig } from "./configured";

export function createBrowserClient() {
  const { supabaseUrl, supabaseAnonKey } = requireSupabaseConfig();
  return createSupabaseBrowserClient(supabaseUrl, supabaseAnonKey);
}
