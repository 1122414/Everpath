import { z } from "zod";

export const pathTypeSchema = z.enum([
  "skill",
  "cultivation",
  "career",
  "body",
  "creation",
  "exploration",
]);

export const pathDraftInputSchema = z
  .object({
    goal: z.string().trim().min(1).max(500),
    context: z.string().trim().max(1000).optional(),
    constraints: z.array(z.string().trim().min(1).max(200)).max(3).optional(),
  })
  .strict();

const pathDraftStageSchema = z
  .object({
    order: z.number().int().min(1).max(8),
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(500),
    suggestedEvidence: z.array(z.string().trim().min(1).max(160)).min(1).max(4),
  })
  .strict();

export const pathDraftSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    type: pathTypeSchema,
    goal: z.string().trim().min(1).max(500),
    stages: z.array(pathDraftStageSchema).min(2).max(8),
  })
  .strict()
  .superRefine((draft, context) => {
    draft.stages.forEach((stage, index) => {
      if (stage.order !== index + 1) {
        context.addIssue({
          code: "custom",
          path: ["stages", index, "order"],
          message: "阶段顺序必须从 1 开始且连续",
        });
      }
    });
  });

export const worldlineLiteInputSchema = z
  .object({
    presetWorld: z.string().trim().min(1).max(80),
    profileSummary: z.string().trim().min(1).max(1000),
    pathSummaries: z.array(z.string().trim().min(1).max(300)).max(8),
    recentRecords: z.array(z.string().trim().min(1).max(300)).max(12),
  })
  .strict();

const worldlineReferenceSchema = z
  .object({
    sourceType: z.enum(["profile", "path", "record"]),
    sourceIndex: z.number().int().min(0),
    summary: z.string().trim().min(1).max(300),
  })
  .strict();

export const worldlineLiteResultSchema = z
  .object({
    role: z.string().trim().min(1).max(120),
    explanation: z.string().trim().min(1).max(800),
    realReferences: z.array(worldlineReferenceSchema).min(1).max(5),
    simulation: z.string().trim().min(1).max(1200),
  })
  .strict();

export type PathType = z.infer<typeof pathTypeSchema>;
export type PathDraftInput = z.infer<typeof pathDraftInputSchema>;
export type PathDraft = z.infer<typeof pathDraftSchema>;
export type WorldlineLiteInput = z.infer<typeof worldlineLiteInputSchema>;
export type WorldlineLiteResult = z.infer<typeof worldlineLiteResultSchema>;
