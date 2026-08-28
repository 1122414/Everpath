import type { PathCreateInput } from "./schema";

type StageInput = PathCreateInput["stages"][number];

export function normalizeStages(stages: StageInput[]) {
  return stages.map((stage, index) => ({
    title: stage.title.trim(),
    description: stage.description.trim(),
    completionCriteria: stage.completionCriteria.trim(),
    position: index + 1,
  }));
}
