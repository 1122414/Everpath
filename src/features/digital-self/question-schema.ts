import { z } from "zod";

export const DIGITAL_SELF_QUESTION_SOURCE_TYPES = ["record","profile_item","belief_version","life_relation","profile_snapshot","path"] as const;
export const digitalSelfQuestionEvidenceSchema = z.object({
  type: z.enum(DIGITAL_SELF_QUESTION_SOURCE_TYPES), id: z.string().uuid(),
  label: z.string().trim().min(1).max(160), summary: z.string().trim().min(1).max(500),
  happenedAt: z.string().datetime({ offset: true }),
  classification: z.enum(["user_fact","evidence_inference","uncertain_inference"]),
}).strict();
export const digitalSelfQuestionInputSchema = z.object({ question: z.string().trim().min(2).max(500), evidence: z.array(digitalSelfQuestionEvidenceSchema).min(1).max(16) }).strict();
export const digitalSelfQuestionRequestSchema = z.object({ question: z.string().trim().min(2).max(500) }).strict();
export const digitalSelfAnswerSchema = z.object({
  summary: z.string().trim().min(1).max(1000),
  observations: z.array(z.object({ statement: z.string().trim().min(1).max(500), classification: z.enum(["user_fact","evidence_inference","uncertain_inference"]), evidenceIndexes: z.array(z.number().int().min(0).max(15)).min(1).max(5), uncertainty: z.enum(["low","meaningful","high"]) })).max(8),
  conflicts: z.array(z.object({ description: z.string().trim().min(1).max(500), evidenceIndexes: z.array(z.number().int().min(0).max(15)).min(2).max(5) })).max(5),
  insufficientEvidence: z.boolean(), missingEvidence: z.string().trim().min(1).max(500).nullable(), diagnosticBoundary: z.string().trim().min(1).max(500).nullable(),
}).strict();
export function digitalSelfAnswerSchemaFor({ evidenceCount }: { evidenceCount: number }) {
  return digitalSelfAnswerSchema.superRefine((answer, context) => {
    answer.observations.forEach((item,index) => item.evidenceIndexes.forEach((sourceIndex) => { if (sourceIndex>=evidenceCount) context.addIssue({code:"custom",path:["observations",index,"evidenceIndexes"],message:"证据引用超出输入范围"}); }));
    answer.conflicts.forEach((item,index) => item.evidenceIndexes.forEach((sourceIndex) => { if (sourceIndex>=evidenceCount) context.addIssue({code:"custom",path:["conflicts",index,"evidenceIndexes"],message:"冲突引用超出输入范围"}); }));
    if (answer.insufficientEvidence && !answer.missingEvidence) context.addIssue({code:"custom",path:["missingEvidence"],message:"证据不足时必须说明缺少内容"});
  });
}
export type DigitalSelfQuestionEvidence=z.infer<typeof digitalSelfQuestionEvidenceSchema>;
export type DigitalSelfQuestionInput=z.infer<typeof digitalSelfQuestionInputSchema>;
export type DigitalSelfAnswer=z.infer<typeof digitalSelfAnswerSchema>;
