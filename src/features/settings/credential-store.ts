import type { SupabaseClient } from "@supabase/supabase-js";

import type { EncryptedCredential } from "./credential-crypto";

export type StoredOpenAiCredential = EncryptedCredential & {
  userId: string;
  provider: "openai";
  keyHint: string;
  validatedAt: string;
};

export class CredentialStoreError extends Error {
  constructor() {
    super("个人凭据存储暂时不可用。");
    this.name = "CredentialStoreError";
  }
}

export async function findOpenAiCredential(
  client: SupabaseClient,
  userId: string,
): Promise<StoredOpenAiCredential | null> {
  const { data, error } = await client
    .from("user_ai_credentials")
    .select(
      "user_id,provider,encrypted_secret,initialization_vector,authentication_tag,key_hint,encryption_version,validated_at",
    )
    .eq("user_id", userId)
    .eq("provider", "openai")
    .maybeSingle();

  if (error) throw new CredentialStoreError();
  if (!data) return null;
  if (data.provider !== "openai" || data.encryption_version !== 1) {
    throw new CredentialStoreError();
  }

  return {
    userId: data.user_id,
    provider: "openai",
    encryptedSecret: data.encrypted_secret,
    initializationVector: data.initialization_vector,
    authenticationTag: data.authentication_tag,
    encryptionVersion: 1,
    keyHint: data.key_hint,
    validatedAt: data.validated_at,
  };
}

export async function upsertOpenAiCredential(
  client: SupabaseClient,
  credential: StoredOpenAiCredential,
) {
  const { error } = await client.from("user_ai_credentials").upsert(
    {
      user_id: credential.userId,
      provider: credential.provider,
      encrypted_secret: credential.encryptedSecret,
      initialization_vector: credential.initializationVector,
      authentication_tag: credential.authenticationTag,
      key_hint: credential.keyHint,
      encryption_version: credential.encryptionVersion,
      validated_at: credential.validatedAt,
    },
    { onConflict: "user_id,provider" },
  );

  if (error) throw new CredentialStoreError();
}

export async function removeOpenAiCredential(
  client: SupabaseClient,
  userId: string,
) {
  const { error } = await client
    .from("user_ai_credentials")
    .delete()
    .eq("user_id", userId)
    .eq("provider", "openai");

  if (error) throw new CredentialStoreError();
}
