import type { PathType } from "@/features/paths/types";
import type { TraceRecord } from "@/features/paths/types";

export const LEARNING_PREFERENCES = [
  "reading",
  "practice",
  "project",
  "coaching",
  "mixed",
] as const;

export type LearningPreference = (typeof LEARNING_PREFERENCES)[number];

export const LEARNING_PREFERENCE_LABELS: Record<LearningPreference, string> = {
  reading: "阅读理解",
  practice: "动手练习",
  project: "项目驱动",
  coaching: "反馈指导",
  mixed: "混合方式",
};

export type PlanningContext = {
  currentLevel: string;
  weeklyMinutes: number;
  learningPreference: LearningPreference;
  relevantExperience: string;
};

export type RoutePlanInput = {
  path: {
    id: string;
    title: string;
    type: PathType;
    goal: string;
    currentStage: {
      title: string;
      learningContent: string;
      evidenceGuidance: string;
    };
  };
  context: PlanningContext;
  recentTraces: Array<{ content: string; happenedAt: string }>;
};

export type RoutePlanStageDraft = {
  order: number;
  title: string;
  learningContent: string;
  practiceActions: string[];
  evidenceGuidance: string;
};

export type RoutePlanDraft = {
  goal: string;
  capabilities: string[];
  stages: RoutePlanStageDraft[];
  contextSummary: string;
  uncertainties: string[];
};

export type NextAction = {
  title: string;
  why: string;
  minutes: number;
  evidencePrompt: string;
};

export type NextActionsResult = {
  contextNote: string;
  usedTraceIndexes: number[];
  actions: NextAction[];
};

export type StallCategory = "consistency" | "difficulty" | "scope";

export type StallInsight = {
  category: StallCategory;
  neutralLabel: string;
  rationale: string;
  uncertainty: string;
  operation: string;
  evidence: TraceRecord[];
};

export type RouteSnapshotStage = {
  title: string;
  learningContent: string;
  practiceActions: string[];
  evidenceGuidance: string;
};

export type RouteSnapshot = {
  title: string;
  goal: string;
  currentStagePosition: number;
  stages: RouteSnapshotStage[];
};

export type AdjustmentProposal = {
  id: string;
  pathId: string;
  category: StallCategory;
  rationale: string;
  operation: string;
  before: RouteSnapshot;
  after: RouteSnapshot;
  status: "pending" | "accepted" | "rejected";
  acceptedVersionNumber: number | null;
  decidedAt: string | null;
  createdAt: string;
};

export type RouteVersionSummary = {
  versionNumber: number;
  source: "replanning" | "template" | "adjustment";
  reason: string;
  createdAt: string;
};
