import { z } from "zod";

import { pathTypeSchema } from "@/features/ai/schemas";

export const learningPreferenceSchema = z.enum([
  "reading",
  "practice",
  "project",
  "coaching",
  "mixed",
]);

export const planningContextSchema = z
  .object({
    currentLevel: z.string().trim().min(1).max(500),
    weeklyMinutes: z.number().int().min(15).max(2400),
    learningPreference: learningPreferenceSchema,
    relevantExperience: z.string().trim().min(1).max(800),
  })
  .strict();

const routePlanCurrentStageSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    learningContent: z.string().trim().min(1).max(800),
    evidenceGuidance: z.string().trim().min(1).max(500),
  })
  .strict();

const routePlanTraceSchema = z
  .object({
    content: z.string().trim().min(1).max(500),
    happenedAt: z.string().datetime(),
  })
  .strict();

export const routePlanInputSchema = z
  .object({
    path: z
      .object({
        id: z.string().uuid(),
        title: z.string().trim().min(1).max(120),
        type: pathTypeSchema,
        goal: z.string().trim().min(1).max(800),
        currentStage: routePlanCurrentStageSchema,
      })
      .strict(),
    context: planningContextSchema,
    recentTraces: z.array(routePlanTraceSchema).max(6),
  })
  .strict();

export const routePlanRequestSchema = z
  .object({
    pathId: z.string().uuid(),
    context: planningContextSchema,
  })
  .strict();

export const routePlanStageDraftSchema = z
  .object({
    order: z.number().int().min(1).max(8),
    title: z.string().trim().min(1).max(120),
    learningContent: z.string().trim().min(1).max(800),
    practiceActions: z.array(z.string().trim().min(1).max(300)).min(1).max(3),
    evidenceGuidance: z.string().trim().min(1).max(500),
  })
  .strict();

export const routePlanDraftSchema = z
  .object({
    goal: z.string().trim().min(1).max(800),
    capabilities: z.array(z.string().trim().min(1).max(160)).min(2).max(5),
    stages: z.array(routePlanStageDraftSchema).min(2).max(8),
    contextSummary: z.string().trim().min(1).max(800),
    uncertainties: z.array(z.string().trim().min(1).max(300)).max(4),
  })
  .strict()
  .superRefine((draft, context) => {
    draft.stages.forEach((stage, index) => {
      if (stage.order !== index + 1) {
        context.addIssue({
          code: "custom",
          path: ["stages", index, "order"],
          message: "路线阶段顺序必须从 1 开始且连续",
        });
      }
    });
    const titles = draft.stages.map((stage) => stage.title.toLocaleLowerCase("zh-CN"));
    if (new Set(titles).size !== titles.length) {
      context.addIssue({
        code: "custom",
        path: ["stages"],
        message: "路线阶段名称不能重复",
      });
    }
  });

export const routePlanConfirmationSchema = z
  .object({
    pathId: z.string().uuid(),
    title: z.string().trim().min(1).max(120),
    goal: z.string().trim().min(1).max(800),
    currentStagePosition: z.number().int().min(1).max(8),
    context: planningContextSchema,
    stages: z.array(routePlanStageDraftSchema.omit({ order: true })).min(2).max(8),
    reason: z.string().trim().min(1).max(500),
  })
  .strict();

export type RoutePlanRequest = z.infer<typeof routePlanRequestSchema>;
export type RoutePlanInput = z.infer<typeof routePlanInputSchema>;
export type RoutePlanDraft = z.infer<typeof routePlanDraftSchema>;
export type RoutePlanConfirmation = z.infer<typeof routePlanConfirmationSchema>;
