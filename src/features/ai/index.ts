import { OpenAiProvider } from "./openai-provider";
import type { AiProvider } from "./provider";

export type AiProviderAvailability =
  | { status: "ready"; provider: AiProvider }
  | { status: "unavailable"; reason: "missing_api_key" };

export function createAiProvider(
  environment: Record<string, string | undefined> = process.env,
): AiProviderAvailability {
  const apiKey = environment.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return { status: "unavailable", reason: "missing_api_key" };
  }

  return {
    status: "ready",
    provider: new OpenAiProvider({
      apiKey,
      model: environment.OPENAI_MODEL?.trim() || undefined,
    }),
  };
}

export * from "./provider";
export * from "./schemas";
