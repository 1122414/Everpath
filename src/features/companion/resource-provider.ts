import type { PathType } from "@/features/paths/types";

export const RESOURCE_CATEGORIES = [
  "music-theory",
  "guitar-practice",
  "web-foundations",
  "web-accessibility",
  "behavior-change",
  "task-starting",
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export type ResourceCandidate = {
  title: string;
  url: string;
  provider: string;
  category: ResourceCategory;
  excerpt?: string;
};

export type TrustedResourceContext = {
  pathType: PathType;
  stageTitle: string;
  learningContent: string;
  categories: ResourceCategory[];
};

export type SafeResourceRecommendation = Omit<ResourceCandidate, "excerpt"> & {
  reason: string;
  suggestedUse: string;
};

export interface ResourceSearchProvider {
  search(
    input: {
      query: string;
      pathType: PathType;
      stageTitle: string;
      categories: ResourceCategory[];
    },
    signal?: AbortSignal,
  ): Promise<ResourceCandidate[]>;
}
