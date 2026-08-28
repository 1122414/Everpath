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
export type ExtensionDefinition={id:string;key:string;name:string;sourceLabel:string;allowedRecordTypes:Array<"trace"|"milestone"|"belief"|"correction"|"achievement">;description:string};
export type ExtensionGrant={id:string;extensionId:string;status:"active"|"revoked";allowedRecordTypes:string[];allowedPathIds:string[];createdAt:string;revokedAt:string|null;lastActivityAt:string|null};
export type TraceProposal={id:string;grantId:string;status:"proposed"|"confirmed"|"ignored"|"unavailable";suggestedType:"trace"|"milestone"|"belief"|"correction"|"achievement";content:string;targetPathIds:string[];rationale:string;occurredAt:string;externalId:string;sourceUrl:string;sourceLabel:string};
export type ExtensionPlatformData={definitions:ExtensionDefinition[];grants:ExtensionGrant[];proposals:TraceProposal[]};
export type CompanionDefinition={id:string;key:string;name:string;supportedDataTypes:Array<"path"|"records">;description:string;safetyNotice:string};
export type CompanionGrant={id:string;companionId:string;status:"active"|"revoked";dataTypes:Array<"path"|"records">;allowedPathIds:string[];createdAt:string;revokedAt:string|null;lastAccessedAt:string|null};
export type CompanionSource={pathId:string;pathTitle:string;activeStage:string|null;recordCount:number};
export type CompanionSuggestion={id:string;grantId:string;suggestion:string;sources:CompanionSource[];createdAt:string};
export type PlatformAudit={id:string;subjectKind:"library"|"path"|"extension"|"proposal"|"companion"|"rating";subjectId:string|null;action:string;metadata:Record<string,unknown>;createdAt:string};
export type CompanionPlatformData={definitions:CompanionDefinition[];grants:CompanionGrant[];suggestions:CompanionSuggestion[];audits:PlatformAudit[]};
