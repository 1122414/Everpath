import type { RecordType } from "@/features/records/types";

export const WORLD_PRESETS = ["magic", "cyberpunk", "medieval"] as const;

export type WorldPreset = (typeof WORLD_PRESETS)[number];

export const WORLD_PRESET_LABELS: Record<WorldPreset, string> = {
  magic: "魔法文明",
  cyberpunk: "赛博都市",
  medieval: "中世纪",
};

export const WORLD_PRESET_DESCRIPTIONS: Record<WorldPreset, string> = {
  magic: "知识会留下纹路，选择会改变星图。",
  cyberpunk: "记忆成为信号，城市由无数路径交叠。",
  medieval: "技艺、誓言与旅途共同定义一个人的位置。",
};

export type WorldlineRealReference = {
  sourceType: "profile" | "path" | "record";
  sourceId: string;
  summary: string;
};

export type WorldlineSession = {
  id: string;
  presetWorld: WorldPreset;
  realReferences: WorldlineRealReference[];
  role: string;
  explanation: string;
  simulation: string;
  createdAt: string;
};

export type WorldlineContext = {
  profile: {
    id: string;
    lifeStage: string | null;
    currentSelf: string | null;
  };
  paths: Array<{
    id: string;
    title: string;
    goal: string;
  }>;
  records: Array<{
    id: string;
    type: RecordType;
    content: string;
  }>;
};

export type WorldlineSessionDraft = Omit<WorldlineSession, "id" | "createdAt">;
