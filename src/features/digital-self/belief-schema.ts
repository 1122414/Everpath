import { z } from "zod";

const optionalRecordIdSchema = z.union([z.string().uuid(), z.literal("")]);

export const createBeliefTopicFormSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    normalizedTopic: z.string().trim().min(1).max(160),
    content: z.string().trim().min(1).max(500),
    effectiveFrom: z.string().date(),
    recordId: optionalRecordIdSchema,
  })
  .strict();

export const appendBeliefVersionFormSchema = z
  .object({
    topicId: z.string().uuid(),
    content: z.string().trim().min(1).max(500),
    effectiveFrom: z.string().date(),
    recordId: optionalRecordIdSchema,
  })
  .strict();

export const beliefSuggestionDecisionFormSchema = z
  .object({
    suggestionId: z.string().uuid(),
    decision: z.enum(["merge", "separate"]),
  })
  .strict();
