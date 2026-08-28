import { z } from "zod";

import {
  PROFILE_CATEGORIES,
  PROFILE_CLASSIFICATIONS,
  PROFILE_SNAPSHOT_REASONS,
  PROFILE_SOURCE_TYPES,
} from "./types";

export const profileCategorySchema = z.enum(PROFILE_CATEGORIES);
export const profileClassificationSchema = z.enum(PROFILE_CLASSIFICATIONS);
export const profileSourceTypeSchema = z.enum(PROFILE_SOURCE_TYPES);
export const profileSnapshotReasonSchema = z.enum(PROFILE_SNAPSHOT_REASONS);

export const profileSnapshotPayloadSchema = z
  .object({
    items: z.array(
      z
        .object({
          id: z.string().uuid(),
          category: profileCategorySchema,
          statement: z.string().trim().min(1).max(500),
          normalizedTopic: z.string().trim().min(1).max(160),
          classification: profileClassificationSchema,
          adoptionStatus: z.literal("adopted"),
          evidenceStatus: z.enum(["supported", "missing"]),
          effectiveFrom: z.string().datetime({ offset: true }),
          effectiveTo: z.string().datetime({ offset: true }).nullable(),
          sources: z.array(
            z
              .object({
                type: profileSourceTypeSchema,
                id: z.string().uuid(),
                label: z.string().trim().min(1).max(160),
                happenedAt: z.string().datetime({ offset: true }),
                availableAtCapture: z.boolean(),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
  })
  .strict();

export const profileEvidenceSchema = z
  .object({
    type: profileSourceTypeSchema,
    id: z.string().uuid(),
    label: z.string().trim().min(1).max(160),
    summary: z.string().trim().min(1).max(500),
    happenedAt: z.string().datetime({ offset: true }),
  })
  .strict();

export const profileCandidateInputSchema = z
  .object({
    evidence: z.array(profileEvidenceSchema).min(1).max(12),
  })
  .strict();

export const profileCandidateSchema = z
  .object({
    category: profileCategorySchema,
    statement: z.string().trim().min(1).max(500),
    normalizedTopic: z.string().trim().min(1).max(160),
    classification: z.enum(["evidence_inference", "uncertain_inference"]),
    usedEvidenceIndexes: z
      .array(z.number().int().min(0).max(11))
      .min(1)
      .max(5)
      .refine((indexes) => new Set(indexes).size === indexes.length, {
        message: "证据引用不能重复",
      }),
    limitation: z.string().trim().min(1).max(300),
  })
  .strict();

export const profileCandidatesResultSchema = z
  .object({
    candidates: z.array(profileCandidateSchema).max(5),
  })
  .strict();

export const profileCandidateRequestSchema = z.object({}).strict();

export const profileFactFormSchema = z
  .object({
    category: profileCategorySchema,
    statement: z.string().trim().min(1).max(500),
    normalizedTopic: z.string().trim().min(1).max(160),
    effectiveFrom: z.string().date(),
  })
  .strict();

export const profileReviewFormSchema = z
  .object({
    itemId: z.string().uuid(),
    decision: z.enum(["confirm", "reject", "correct"]),
    correctedStatement: z.string().trim().max(500),
    expectedUpdatedAt: z.string().datetime({ offset: true }),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.decision === "correct" && !value.correctedStatement) {
      context.addIssue({
        code: "custom",
        path: ["correctedStatement"],
        message: "纠正时必须填写新的事实陈述",
      });
    }
  });

export function profileCandidatesResultSchemaFor({
  evidenceCount,
}: {
  evidenceCount: number;
}) {
  return profileCandidatesResultSchema.superRefine((result, context) => {
    result.candidates.forEach((candidate, candidateIndex) => {
      if (
        candidate.classification === "evidence_inference"
        && candidate.usedEvidenceIndexes.length < 2
      ) {
        context.addIssue({
          code: "custom",
          path: ["candidates", candidateIndex, "usedEvidenceIndexes"],
          message: "有证据推断至少引用两条独立证据",
        });
      }
      candidate.usedEvidenceIndexes.forEach((evidenceIndex, indexPosition) => {
        if (evidenceIndex >= evidenceCount) {
          context.addIssue({
            code: "custom",
            path: ["candidates", candidateIndex, "usedEvidenceIndexes", indexPosition],
            message: "证据引用超出输入范围",
          });
        }
      });
    });
  });
}

export type ProfileEvidence = z.infer<typeof profileEvidenceSchema>;
export type ProfileCandidateInput = z.infer<typeof profileCandidateInputSchema>;
export type ProfileCandidate = z.infer<typeof profileCandidateSchema>;
export type ProfileCandidatesResult = z.infer<typeof profileCandidatesResultSchema>;
