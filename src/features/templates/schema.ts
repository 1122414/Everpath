import { z } from "zod";

import { pathTypeSchema } from "@/features/paths/schema";

export const pathTemplateReferenceSchema = z
  .object({
    key: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    version: z.number().int().positive(),
  })
  .strict();

const officialPathTemplateStageSchema = z
  .object({
    order: z.number().int().min(1).max(8),
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    completionCriteria: z.string().trim().min(1),
  })
  .strict();

export const officialPathTemplateSchema = z
  .object({
    key: pathTemplateReferenceSchema.shape.key,
    version: pathTemplateReferenceSchema.shape.version,
    source: z.string().trim().min(1),
    title: z.string().trim().min(1),
    type: pathTypeSchema,
    goal: z.string().trim().min(1),
    summary: z.string().trim().min(1),
    stages: z.array(officialPathTemplateStageSchema).min(2).max(8),
    stallCategories: z.array(z.string().trim().min(1)).min(1).max(8),
    resourceCategories: z.array(z.string().trim().min(1)).min(1).max(8),
  })
  .strict()
  .superRefine((template, context) => {
    const titles = new Set<string>();
    template.stages.forEach((stage, index) => {
      if (stage.order !== index + 1) {
        context.addIssue({
          code: "custom",
          path: ["stages", index, "order"],
          message: "模板阶段顺序必须从 1 开始且连续",
        });
      }
      const normalizedTitle = stage.title.toLocaleLowerCase("zh-CN");
      if (titles.has(normalizedTitle)) {
        context.addIssue({
          code: "custom",
          path: ["stages", index, "title"],
          message: "模板阶段名称不能重复",
        });
      }
      titles.add(normalizedTitle);
    });
  });

export const officialPathTemplatesSchema = z.array(officialPathTemplateSchema).length(3);
