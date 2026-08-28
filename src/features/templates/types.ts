import type { PathType } from "@/features/paths/types";

export type OfficialPathTemplateStage = {
  order: number;
  title: string;
  description: string;
  completionCriteria: string;
};

export type OfficialPathTemplate = {
  key: string;
  version: number;
  source: string;
  title: string;
  type: PathType;
  goal: string;
  summary: string;
  stages: OfficialPathTemplateStage[];
  stallCategories: string[];
  resourceCategories: string[];
};

export type PathTemplateReference = Pick<OfficialPathTemplate, "key" | "version">;
