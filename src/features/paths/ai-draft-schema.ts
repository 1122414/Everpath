import { z } from "zod";

import {
  pathDraftInputSchema,
  pathDraftSchema,
  type PathDraftInput,
} from "@/features/ai/schemas";

import { pathCreateSchema, type PathCreateInput } from "./schema";

const optionalAnswer = (maximum: number) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().trim().min(1).max(maximum).optional(),
  );

export const aiPathDraftRequestSchema = z
  .object({
    goal: z.string().trim().min(1, "请先描述你想走向哪里").max(500),
    currentLevel: optionalAnswer(300),
    targetState: optionalAnswer(300),
    timeCommitment: optionalAnswer(200),
  })
  .strict();

export type AiPathDraftRequest = z.infer<typeof aiPathDraftRequestSchema>;
export type EditablePathDraft = PathCreateInput;

export function toProviderPathDraftInput(
  request: AiPathDraftRequest,
): PathDraftInput {
  const context = [
    request.currentLevel ? `当前基础：${request.currentLevel}` : null,
    request.targetState ? `希望抵达：${request.targetState}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return pathDraftInputSchema.parse({
    goal: request.goal,
    context: context || undefined,
    constraints: request.timeCommitment
      ? [`可投入时间：${request.timeCommitment}`]
      : undefined,
  });
}

export function toEditablePathDraft(input: unknown): EditablePathDraft {
  const draft = pathDraftSchema.parse(input);

  return pathCreateSchema.parse({
    title: draft.title,
    type: draft.type,
    goal: draft.goal,
    stages: draft.stages.map((stage) => ({
      title: stage.title,
      description: stage.description,
      completionCriteria: stage.suggestedEvidence.join("；"),
    })),
  });
}
