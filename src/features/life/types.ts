export const LIFE_FILTERS = [
  "all",
  "milestone",
  "progression",
  "belief",
  "correction",
  "achievement",
] as const;

export type LifeFilter = (typeof LIFE_FILTERS)[number];
export type LifeEventKind = Exclude<LifeFilter, "all">;

export const LIFE_FILTER_LABELS: Record<LifeFilter, string> = {
  all: "全部",
  milestone: "节点",
  progression: "进境",
  belief: "信念",
  correction: "修正",
  achievement: "成就",
};

export type LifeEvent = {
  id: string;
  kind: LifeEventKind;
  content: string;
  happenedAt: string;
  createdAt: string;
  pathTags: Array<{ id: string; title: string }>;
  targetStageTitle: string | null;
};
