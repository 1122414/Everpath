export const PATH_TYPES = [
  "skill",
  "cultivation",
  "career",
  "body",
  "creation",
  "exploration",
] as const;

export const PATH_STATUSES = ["active", "paused", "completed"] as const;

export type PathType = (typeof PATH_TYPES)[number];
export type PathStatus = (typeof PATH_STATUSES)[number];

export const PATH_TYPE_LABELS: Record<PathType, string> = {
  skill: "技能径",
  cultivation: "修身径",
  career: "职业径",
  body: "身体径",
  creation: "创作径",
  exploration: "探索径",
};

export const PATH_STATUS_LABELS: Record<PathStatus, string> = {
  active: "进行中",
  paused: "已暂停",
  completed: "已完成",
};

export type PathStage = {
  id: string;
  pathId: string;
  position: number;
  title: string;
  description: string | null;
  completionCriteria: string | null;
  practiceActions?: string[];
  isActive?: boolean;
  routeRevision?: number;
};

export type Path = {
  id: string;
  title: string;
  type: PathType;
  goal: string;
  status: PathStatus;
  currentStageId: string | null;
  templateKey?: string | null;
  templateVersion?: number | null;
  stages: PathStage[];
  createdAt: string;
  updatedAt: string;
};

export type TraceRecord = {
  id: string;
  content: string;
  happenedAt: string;
  createdAt: string;
};

export type ProgressionEvent = {
  id: string;
  pathId: string;
  fromStageId: string;
  targetStageId: string;
  reason: string;
  happenedAt: string;
  createdAt: string;
  traceIds: string[];
  fromStageTitle?: string;
  targetStageTitle?: string;
};
