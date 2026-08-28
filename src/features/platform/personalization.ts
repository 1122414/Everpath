import { externalActivityInputSchema, type ExternalActivityInput, type LibraryPublication } from "./schemas";

export type PublishedLibraryVersion = LibraryPublication & { id: string; version: number };

export function createAdaptationDraft(version: PublishedLibraryVersion, focus: string) {
  const normalizedFocus = focus.trim();
  return {
    confirmed: false as const,
    source: { id: version.id, pathKey: version.pathKey, version: version.version, sourceType: version.sourceType },
    title: version.title,
    type: version.type,
    goal: version.goal,
    focus: normalizedFocus,
    stages: version.stages.map((stage) => ({
      ...stage,
      practiceActions: normalizedFocus ? [...stage.practiceActions, normalizedFocus] : [...stage.practiceActions],
    })),
  };
}

export function normalizeExternalActivity(input: ExternalActivityInput) {
  const parsed = externalActivityInputSchema.parse(input);
  return {
    grantId: parsed.grantId,
    externalId: parsed.externalId.toLocaleLowerCase("en-US"),
    title: parsed.title,
    summary: parsed.summary,
    occurredAt: new Date(parsed.occurredAt).toISOString(),
    sourceUrl: parsed.sourceUrl,
    suggestedType: parsed.suggestedType,
    targetPathIds: [...new Set(parsed.targetPathIds)].sort(),
  };
}
