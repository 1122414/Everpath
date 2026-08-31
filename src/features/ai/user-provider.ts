import type { SupabaseClient } from "@supabase/supabase-js";

import { decryptPersonalApiKey } from "@/features/settings/credential-crypto";
import { findOpenAiCredential } from "@/features/settings/credential-store";

import { createAiProvider, type AiProviderAvailability } from "./index";

type ProviderEnvironment = Record<string, string | undefined>;
type CreateProvider = (
  environment: ProviderEnvironment,
) => AiProviderAvailability;

type CreateAiProviderForUserOptions = {
  userId: string;
  supabase: SupabaseClient;
  environment?: ProviderEnvironment;
  createProvider?: CreateProvider;
};

export async function createAiProviderForUser({
  userId,
  supabase,
  environment = process.env,
  createProvider = createAiProvider,
}: CreateAiProviderForUserOptions): Promise<AiProviderAvailability> {
  if (environment.AI_PROVIDER?.trim() === "fake") {
    return createProvider(environment);
  }

  let credential;
  try {
    credential = await findOpenAiCredential(supabase, userId);
  } catch {
    return {
      status: "unavailable",
      reason: "personal_credential_unavailable",
    };
  }

  if (!credential) {
    return createProvider(environment);
  }

  try {
    const apiKey = decryptPersonalApiKey(credential, userId, environment);
    return createProvider({
      ...environment,
      OPENAI_API_KEY: apiKey,
    });
  } catch {
    return {
      status: "unavailable",
      reason: "credential_decryption_failed",
    };
  }
}
