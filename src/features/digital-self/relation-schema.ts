import { z } from "zod";

import { LIFE_RELATION_NODE_TYPES, LIFE_RELATION_TYPES } from "./types";

export const lifeRelationNodeTypeSchema = z.enum(LIFE_RELATION_NODE_TYPES);
export const lifeRelationTypeSchema = z.enum(LIFE_RELATION_TYPES);
export const lifeRelationContextNodeSchema = z.object({
  type: lifeRelationNodeTypeSchema,
  id: z.string().uuid(),
  label: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(500),
  happenedAt: z.string().datetime({ offset: true }),
}).strict();
export const lifeRelationContextSchema = z.object({
  nodes: z.array(lifeRelationContextNodeSchema).min(1).max(12),
}).strict();
export const lifeRelationCandidateSchema = z.object({
  fromNodeIndex: z.number().int().min(0).max(11),
  toNodeIndex: z.number().int().min(0).max(11),
  relationType: lifeRelationTypeSchema,
  statement: z.string().trim().min(1).max(500).refine(
    (value) => !/导致|证明|诊断/.test(value),
    "关系建议不能声称已证明的因果或诊断",
  ),
  evidenceNodeIndexes: z.array(z.number().int().min(0).max(11)).min(1).max(5)
    .refine((values) => new Set(values).size === values.length, "依据不能重复"),
}).strict();
export const lifeRelationCandidatesSchema = z.object({ candidates: z.array(lifeRelationCandidateSchema).max(5) }).strict();
export const lifeRelationRequestSchema = z.object({}).strict();
export const lifeRelationReviewFormSchema = z.object({
  relationId: z.string().uuid(),
  decision: z.enum(["confirm", "reject", "correct"]),
  correctedRelationType: z.union([lifeRelationTypeSchema, z.literal("")]),
  correctedStatement: z.string().trim().max(500),
  expectedUpdatedAt: z.string().datetime({ offset: true }),
}).strict().superRefine((value, context) => {
  if (value.decision === "correct" && (!value.correctedRelationType || !value.correctedStatement)) {
    context.addIssue({ code: "custom", path: ["correctedStatement"], message: "纠正关系时必须补全类型与陈述" });
  }
});

export function lifeRelationCandidatesSchemaFor({ nodeCount }: { nodeCount: number }) {
  return lifeRelationCandidatesSchema.superRefine((result, context) => {
    result.candidates.forEach((candidate, index) => {
      if (candidate.fromNodeIndex === candidate.toNodeIndex) {
        context.addIssue({ code: "custom", path: ["candidates", index], message: "关系端点不能相同" });
      }
      [candidate.fromNodeIndex, candidate.toNodeIndex, ...candidate.evidenceNodeIndexes].forEach((nodeIndex) => {
        if (nodeIndex >= nodeCount) context.addIssue({ code: "custom", path: ["candidates", index], message: "节点引用超出输入范围" });
      });
    });
  });
}

export type LifeRelationContext = z.infer<typeof lifeRelationContextSchema>;
export type LifeRelationContextNode = z.infer<typeof lifeRelationContextNodeSchema>;
export type LifeRelationCandidate = z.infer<typeof lifeRelationCandidateSchema>;
export type LifeRelationCandidates = z.infer<typeof lifeRelationCandidatesSchema>;
