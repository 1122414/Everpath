import { z } from "zod";

import { RECORD_TYPES } from "./types";

export const recordCreateSchema = z.object({
  type: z.enum(RECORD_TYPES),
  content: z.string().trim().min(1, "请写下发生了什么"),
  happenedAt: z.string().date("请选择发生日期"),
  pathIds: z.array(z.string().uuid()).transform((ids) => [...new Set(ids)]),
});
