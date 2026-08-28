import type { PathType } from "@/features/paths/types";

export type LibraryStage = { order:number; title:string; description:string; completionCriteria:string; practiceActions:string[] };
export type LibraryVersion = {
  id:string; pathKey:string; version:number; sourceType:"official"|"professional"|"community"; creatorName:string;
  title:string; type:PathType; goal:string; targetAudience:string; stages:LibraryStage[]; progressionReferences:string[];
  recommendedResources:Array<{title:string;url?:string}>; commonStalls:string[]; applicableConditions:string[]; unsuitableConditions:string[];
  updateCommitment:string; publishedAt:string;
};
export type MarketplaceListing={id:string;libraryVersionId:string;pricing:"free"|"paid_unavailable";priceLabel:string;updateCommitment:string;ratingCount:number;averageRating:number|null};
export type LibraryPlatformData={versions:LibraryVersion[];ownVersions:LibraryVersion[];listings:MarketplaceListing[];adoptedVersionIds:string[]};
export type PlatformPath={id:string;title:string;type:PathType;goal:string;currentStageTitle:string|null};
