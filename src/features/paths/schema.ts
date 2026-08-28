import { z } from "zod";

import { PATH_STATUSES, PATH_TYPES } from "./types";

export const pathTypeSchema = z.enum(PATH_TYPES);
export const pathStatusSchema = z.enum(PATH_STATUSES);

export const pathStageInputSchema = z.object({
  title: z.string().trim().min(1, "请输入阶段名称"),
  description: z.string().trim().default(""),
  completionCriteria: z.string().trim().default(""),
});

export const pathCreateSchema = z
  .object({
    title: z.string().trim().min(1, "请输入 Path 名称"),
    type: pathTypeSchema,
    goal: z.string().trim().min(1, "请输入最终目标"),
    stages: z.array(pathStageInputSchema).min(2, "至少需要 2 个阶段").max(8, "最多 8 个阶段"),
  })
  .superRefine((value, context) => {
    const seen = new Set<string>();
    value.stages.forEach((stage, index) => {
      const key = stage.title.trim().toLocaleLowerCase();
      if (seen.has(key)) {
        context.addIssue({
          code: "custom",
          path: ["stages", index, "title"],
          message: "阶段名称不能重复",
        });
      }
      seen.add(key);
    });
  });

export const pathStatusUpdateSchema = z.object({
  pathId: z.string().uuid(),
  status: pathStatusSchema,
});

export const traceCreateSchema = z.object({
  pathId: z.string().uuid(),
  content: z.string().trim().min(1, "请写下这次足迹"),
  happenedAt: z.string().date("请选择发生日期"),
});

export const progressionCreateSchema = z.object({
  pathId: z.string().uuid(),
  targetStageId: z.string().uuid(),
  reason: z.string().trim().min(1, "请写下你认为可以进境的理由"),
  happenedAt: z.string().date("请选择进境日期"),
  traceIds: z.array(z.string().uuid()).transform((ids) => [...new Set(ids)]),
});

export type PathCreateInput = z.infer<typeof pathCreateSchema>;
