import type { RecordType } from "@/features/records/types";

export type HomeProfile = {
  id: string;
  nickname: string;
  lifeStage: string | null;
  currentSelf: string | null;
};

export type HomePath = {
  id: string;
  title: string;
  currentStageTitle: string | null;
  updatedAt: string;
};

export type HomeRecordInput = {
  id: string;
  type: RecordType;
  content: string;
  happenedAt: string;
  pathTitles: string[];
};

export type HomeProgressionInput = {
  id: string;
  pathTitle: string;
  targetStageTitle: string;
  reason: string;
  happenedAt: string;
};

export type HomeChange =
  | (HomeRecordInput & { kind: "record" })
  | (HomeProgressionInput & { kind: "progression" });

export type HomeSnapshotInput = {
  profile: HomeProfile;
  paths: HomePath[];
  records: HomeRecordInput[];
  progressions: HomeProgressionInput[];
};

export type HomeSnapshot = {
  profile: HomeProfile;
  activePaths: HomePath[];
  latestProgression: HomeProgressionInput | null;
  recentChanges: HomeChange[];
};
