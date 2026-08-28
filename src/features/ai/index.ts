import { OpenAiProvider } from "./openai-provider";
import { FakeAiProvider } from "./fake-provider";
import type { AiProvider } from "./provider";

export type AiProviderAvailability =
  | { status: "ready"; provider: AiProvider }
  | {
      status: "unavailable";
      reason: "missing_api_key" | "fake_provider_forbidden";
    };

export function createAiProvider(
  environment: Record<string, string | undefined> = process.env,
): AiProviderAvailability {
  if (environment.AI_PROVIDER?.trim() === "fake") {
    if (environment.NODE_ENV === "production") {
      return { status: "unavailable", reason: "fake_provider_forbidden" };
    }
    return { status: "ready", provider: new FakeAiProvider() };
  }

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
