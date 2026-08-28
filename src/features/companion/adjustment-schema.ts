import { z } from "zod";

export const routeSnapshotStageSchema = z.object({
  title: z.string().trim().min(1),
  learningContent: z.string().trim().min(1),
  practiceActions: z.array(z.string().trim().min(1)).max(3),
  evidenceGuidance: z.string().trim().min(1),
}).strict();

export const routeSnapshotSchema = z.object({
  title: z.string().trim().min(1),
  goal: z.string().trim().min(1),
  currentStagePosition: z.number().int().min(1).max(8),
  stages: z.array(routeSnapshotStageSchema).min(2).max(8),
}).strict();

export const adjustmentProposalRequestSchema = z.object({
  pathId: z.string().uuid(),
}).strict();

export const adjustmentDecisionSchema = z.object({
  proposalId: z.string().uuid(),
  pathId: z.string().uuid(),
  decision: z.enum(["accepted", "rejected"]),
}).strict();
