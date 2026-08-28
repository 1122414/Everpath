import { z } from "zod";

import {
  worldlineLiteInputSchema,
  worldlineLiteResultSchema,
  type WorldlineLiteResult,
} from "@/features/ai/schemas";
import { RECORD_TYPE_LABELS } from "@/features/records/types";

import {
  WORLD_PRESET_LABELS,
  WORLD_PRESETS,
  type WorldPreset,
  type WorldlineContext,
  type WorldlineRealReference,
} from "./types";

export const worldPresetSchema = z.enum(WORLD_PRESETS);
export const worldlineRequestSchema = z
  .object({ presetWorld: worldPresetSchema })
  .strict();

export const worldlineRealReferenceSchema = z
  .object({
    sourceType: z.enum(["profile", "path", "record"]),
    sourceId: z.uuid(),
    summary: z.string().trim().min(1).max(300),
  })
  .strict();

export const worldlineSessionSchema = z
  .object({
    id: z.uuid(),
    presetWorld: worldPresetSchema,
    realReferences: z.array(worldlineRealReferenceSchema).min(1).max(5),
    role: z.string().trim().min(1).max(120),
    explanation: z.string().trim().min(1).max(800),
    simulation: z.string().trim().min(1).max(1200),
    createdAt: z.string().min(1),
  })
  .strict();

type ReferenceSource = WorldlineRealReference;

export type PreparedWorldlineContext = {
  input: z.infer<typeof worldlineLiteInputSchema>;
  sources: Record<"profile" | "path" | "record", ReferenceSource[]>;
  sufficient: boolean;
};

export class WorldlineReferenceError extends Error {
  constructor() {
    super("Worldline reference is outside the selected context");
    this.name = "WorldlineReferenceError";
  }
}

export function prepareWorldlineContext(
  context: WorldlineContext,
  presetWorld: WorldPreset,
): PreparedWorldlineContext {
  const profileParts = [
    context.profile.lifeStage ? `人生阶段：${context.profile.lifeStage}` : null,
    context.profile.currentSelf ? `此刻的我：${context.profile.currentSelf}` : null,
  ].filter(Boolean);
  const profileSummary = profileParts.length
    ? profileParts.join("；")
    : "已完成基础档案，尚未补充人生阶段或此刻自述。";

  const pathSources = context.paths.slice(0, 4).map((path) => ({
    sourceType: "path" as const,
    sourceId: path.id,
    summary: `${path.title}：${path.goal}`.slice(0, 300),
  }));
  const recordSources = context.records.slice(0, 6).map((record) => ({
    sourceType: "record" as const,
    sourceId: record.id,
    summary: `${RECORD_TYPE_LABELS[record.type]}：${record.content}`.slice(0, 300),
  }));
  const profileSources = [
    {
      sourceType: "profile" as const,
      sourceId: context.profile.id,
      summary: profileSummary,
    },
  ];

  return {
    input: worldlineLiteInputSchema.parse({
      presetWorld: WORLD_PRESET_LABELS[presetWorld],
      profileSummary,
      pathSummaries: pathSources.map((source) => source.summary),
      recentRecords: recordSources.map((source) => source.summary),
    }),
    sources: {
      profile: profileSources,
      path: pathSources,
      record: recordSources,
    },
    sufficient:
      profileParts.length > 0 || pathSources.length > 0 || recordSources.length > 0,
  };
}

export function resolveRealReferences(
  rawResult: unknown,
  sources: PreparedWorldlineContext["sources"],
): { result: WorldlineLiteResult; realReferences: WorldlineRealReference[] } {
  const result = worldlineLiteResultSchema.parse(rawResult);
  const references = result.realReferences.map((reference) => {
    const source = sources[reference.sourceType][reference.sourceIndex];
    if (!source) throw new WorldlineReferenceError();
    return source;
  });
  const unique = references.filter(
    (reference, index) =>
      references.findIndex(
        (candidate) =>
          candidate.sourceType === reference.sourceType &&
          candidate.sourceId === reference.sourceId,
      ) === index,
  );
  if (unique.length === 0) throw new WorldlineReferenceError();

  return { result, realReferences: unique };
}
