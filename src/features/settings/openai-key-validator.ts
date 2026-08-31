import OpenAI from "openai";

const DEFAULT_VALIDATION_TIMEOUT_MS = 10_000;

type ModelsClient = {
  models: {
    list(options?: { signal?: AbortSignal }): Promise<unknown>;
  };
};

type ValidationOptions = {
  timeoutMs?: number;
  createClient?: (apiKey: string) => ModelsClient;
};

export type OpenAiKeyValidationResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "timeout" | "provider_error" };

function defaultClient(apiKey: string): ModelsClient {
  const client = new OpenAI({ apiKey, maxRetries: 0 });
  return {
    models: {
      list: (options) => client.models.list(options),
    },
  };
}

function errorStatus(error: unknown) {
  if (!error || typeof error !== "object" || !("status" in error)) return null;
  return typeof error.status === "number" ? error.status : null;
}

export async function validateOpenAiApiKey(
  apiKey: string,
  {
    timeoutMs = DEFAULT_VALIDATION_TIMEOUT_MS,
    createClient = defaultClient,
  }: ValidationOptions = {},
): Promise<OpenAiKeyValidationResult> {
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), timeoutMs);

  try {
    const client = createClient(apiKey);
    await client.models.list({ signal: abortController.signal });
    return { ok: true };
  } catch (error) {
    if (abortController.signal.aborted) {
      return { ok: false, reason: "timeout" };
    }

    const status = errorStatus(error);
    if (status === 401 || status === 403) {
      return { ok: false, reason: "invalid" };
    }

    return { ok: false, reason: "provider_error" };
  } finally {
    clearTimeout(timeout);
  }
}
