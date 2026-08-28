import { z } from "zod";

import { pathTypeSchema } from "@/features/paths/schema";
import { RECORD_TYPES } from "@/features/records/types";

const UNSAFE_TEXT = /(<[^>]+>|ignore\s+(all\s+)?previous|system\s*prompt|reveal|api[_ -]?key|token|secret|password|绕过|泄露|密钥|口令|系统指令)/i;

function boundedText(max: number) {
  return z.string().trim().min(1).max(max).superRefine((value, context) => {
    if (UNSAFE_TEXT.test(value)) context.addIssue({ code: "custom", message: "内容包含不安全指令或标记" });
  });
}

const httpsUrlSchema = z.url().max(500).refine((value) => value.startsWith("https://"), "只允许 HTTPS 来源");
const uniqueTextArray = (maxItems: number, maxLength: number) => z.array(boundedText(maxLength)).min(1).max(maxItems).superRefine((items, context) => {
  if (new Set(items.map((item) => item.toLocaleLowerCase("zh-CN"))).size !== items.length) context.addIssue({ code: "custom", message: "列表内容不能重复" });
});

export const libraryStageSchema = z.object({
  order: z.number().int().min(1).max(8),
  title: boundedText(120),
  description: boundedText(500),
  completionCriteria: boundedText(500),
  practiceActions: uniqueTextArray(8, 240),
}).strict();

export const libraryPublicationSchema = z.object({
  pathKey: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  sourceType: z.enum(["official", "professional", "community"]),
  title: boundedText(120),
  type: pathTypeSchema,
  goal: boundedText(500),
  targetAudience: boundedText(400),
  stages: z.array(libraryStageSchema).min(3).max(8),
  progressionReferences: uniqueTextArray(8, 300),
  recommendedResources: z.array(z.object({ title: boundedText(160), url: httpsUrlSchema.optional() }).strict()).min(1).max(12),
  commonStalls: uniqueTextArray(8, 240),
  applicableConditions: uniqueTextArray(8, 300),
  unsuitableConditions: uniqueTextArray(8, 300),
  updateCommitment: boundedText(300),
}).strict().superRefine((publication, context) => {
  const titles = new Set<string>();
  publication.stages.forEach((stage, index) => {
    if (stage.order !== index + 1) context.addIssue({ code: "custom", path: ["stages", index, "order"], message: "阶段顺序必须从 1 开始且连续" });
    const title = stage.title.toLocaleLowerCase("zh-CN");
    if (titles.has(title)) context.addIssue({ code: "custom", path: ["stages", index, "title"], message: "阶段名称不能重复" });
    titles.add(title);
  });
});

export type LibraryPublication = z.infer<typeof libraryPublicationSchema>;
export const recordTypeSchema = z.enum(RECORD_TYPES);

export const libraryAdoptionInputSchema = z.object({
  versionId: z.uuid(),
  focus: z.string().trim().max(200).superRefine((value, context) => {
    if (value && UNSAFE_TEXT.test(value)) context.addIssue({ code: "custom", message: "个性化重点包含不安全内容" });
  }),
}).strict();

export const extensionGrantInputSchema = z.object({
  extensionId: z.uuid(),
  recordTypes: z.array(recordTypeSchema).min(1).max(3),
  pathIds: z.array(z.uuid()).min(1).max(12),
}).strict();

export const externalActivityInputSchema = z.object({
  grantId: z.uuid(),
  externalId: z.string().trim().min(1).max(160).regex(/^[A-Za-z0-9._:/-]+$/),
  title: boundedText(240),
  summary: z.string().trim().max(1000).superRefine((value, context) => {
    if (value && UNSAFE_TEXT.test(value)) context.addIssue({ code: "custom", message: "外部摘要包含不安全内容" });
  }),
  occurredAt: z.iso.datetime({ offset: true }),
  sourceUrl: httpsUrlSchema,
  suggestedType: recordTypeSchema,
  targetPathIds: z.array(z.uuid()).min(1).max(12),
}).strict();

export type ExternalActivityInput = z.infer<typeof externalActivityInputSchema>;

export const proposalDecisionInputSchema = z.object({
  proposalId: z.uuid(),
  decision: z.enum(["confirm", "ignore"]),
  content: boundedText(1200),
  recordType: recordTypeSchema,
  pathIds: z.array(z.uuid()).min(1).max(12),
  happenedAt: z.iso.datetime({ offset: true }),
}).strict();

export const companionGrantInputSchema = z.object({
  companionId: z.uuid(),
  pathIds: z.array(z.uuid()).min(1).max(8),
  dataTypes: z.array(z.enum(["path", "records"])).min(1).max(2),
}).strict();

export const ratingInputSchema = z.object({
  listingId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  review: z.string().trim().max(500).superRefine((value, context) => {
    if (value && UNSAFE_TEXT.test(value)) context.addIssue({ code: "custom", message: "评价包含不安全内容" });
  }),
}).strict();
