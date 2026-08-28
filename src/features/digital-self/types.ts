export const PROFILE_CATEGORIES = [
  "life_stage",
  "skill",
  "interest",
  "active_path",
  "completed_path",
  "correction",
  "belief",
  "experience",
  "achievement",
  "preference",
] as const;

export const PROFILE_CLASSIFICATIONS = [
  "user_fact",
  "evidence_inference",
  "uncertain_inference",
] as const;

export const PROFILE_SOURCE_TYPES = [
  "profile",
  "path",
  "path_stage",
  "record",
  "progression_event",
  "route_version",
] as const;

export type ProfileCategory = (typeof PROFILE_CATEGORIES)[number];
export type ProfileClassification = (typeof PROFILE_CLASSIFICATIONS)[number];
export type ProfileSourceType = (typeof PROFILE_SOURCE_TYPES)[number];

export type ProjectedProfileFact = {
  category: ProfileCategory;
  statement: string;
  normalizedTopic: string;
  classification: "user_fact";
  effectiveFrom: string;
  source: {
    type: ProfileSourceType;
    id: string;
  };
};

export type ProfileItemSource = {
  id: string;
  type: ProfileSourceType;
  label: string;
  happenedAt: string;
};

export type ProfileItem = {
  id: string;
  category: ProfileCategory;
  statement: string;
  normalizedTopic: string;
  classification: ProfileClassification;
  adoptionStatus: "pending" | "adopted" | "rejected" | "corrected" | "archived";
  evidenceStatus: "supported" | "missing";
  effectiveFrom: string;
  updatedAt: string;
  sources: ProfileItemSource[];
};

export const PROFILE_SNAPSHOT_REASONS = [
  "baseline",
  "manual",
  "manual_fact",
  "inference_confirmed",
  "inference_rejected",
  "inference_corrected",
  "projection_sync",
] as const;

export type ProfileSnapshotReason = (typeof PROFILE_SNAPSHOT_REASONS)[number];

export type ProfileSnapshotSource = ProfileItemSource & {
  available: boolean;
};

export type ProfileSnapshotItem = Omit<ProfileItem, "updatedAt" | "sources"> & {
  effectiveTo: string | null;
  sources: ProfileSnapshotSource[];
};

export type ProfileSnapshot = {
  id: string;
  versionNumber: number;
  capturedAt: string;
  reason: ProfileSnapshotReason;
  items: ProfileSnapshotItem[];
};

export type BeliefVersionSource = {
  id: string;
  label: string;
  happenedAt: string;
  available: boolean;
};

export type BeliefVersion = {
  id: string;
  versionNumber: number;
  content: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  changeKind: "introduced" | "revised";
  sources: BeliefVersionSource[];
};

export type BeliefTopic = {
  id: string;
  title: string;
  normalizedTopic: string;
  versions: BeliefVersion[];
};

export type BeliefTopicSuggestion = {
  id: string;
  suggestedTopicId: string;
  suggestedTopicTitle: string;
  proposedTitle: string;
  proposedNormalizedTopic: string;
  proposedContent: string;
  proposedEffectiveFrom: string;
  sourceRecordId: string;
};

export type BeliefRecordOption = {
  id: string;
  content: string;
  happenedAt: string;
};

export const LIFE_RELATION_NODE_TYPES = [
  "record",
  "profile_item",
  "belief_version",
  "path",
  "path_stage",
  "progression_event",
] as const;
export const LIFE_RELATION_TYPES = [
  "preceded",
  "influenced",
  "supported",
  "challenged",
  "revised",
] as const;
export type LifeRelationNodeType = (typeof LIFE_RELATION_NODE_TYPES)[number];
export type LifeRelationType = (typeof LIFE_RELATION_TYPES)[number];
export type LifeRelationNode = {
  type: LifeRelationNodeType;
  id: string;
  label: string;
  happenedAt: string;
};
export type LifeRelation = {
  id: string;
  from: LifeRelationNode;
  to: LifeRelationNode;
  relationType: LifeRelationType;
  statement: string;
  status: "proposed" | "confirmed" | "rejected" | "corrected";
  updatedAt: string;
  evidence: LifeRelationNode[];
};

export const PROFILE_CATEGORY_LABELS: Record<ProfileCategory, string> = {
  life_stage: "人生阶段",
  skill: "技能与能力",
  interest: "兴趣",
  active_path: "正在走的 Path",
  completed_path: "已完成的 Path",
  correction: "修正项",
  belief: "信念",
  experience: "重要经历",
  achievement: "成就",
  preference: "偏好与倾向",
};

export const PROFILE_CLASSIFICATION_LABELS: Record<ProfileClassification, string> = {
  user_fact: "用户事实",
  evidence_inference: "有证据推断",
  uncertain_inference: "不确定推断",
};
