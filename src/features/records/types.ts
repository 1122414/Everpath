export const RECORD_TYPES = [
  "trace",
  "milestone",
  "belief",
  "correction",
  "achievement",
] as const;

export type RecordType = (typeof RECORD_TYPES)[number];

export const RECORD_TYPE_LABELS: Record<RecordType, string> = {
  trace: "一次进展",
  milestone: "一个人生节点",
  belief: "一个新的认识",
  correction: "一个想改变的问题",
  achievement: "一项成就",
};

export type LifeRecord = {
  id: string;
  type: RecordType;
  content: string;
  happenedAt: string;
  createdAt: string;
  paths: Array<{ id: string; title: string }>;
};
