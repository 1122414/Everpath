import type { PathStatus } from "@/features/paths/types";
import type { RecordType } from "@/features/records/types";

import type { ProfileCategory, ProjectedProfileFact } from "./types";

type ProjectionInput = {
  profile: {
    id: string;
    lifeStage: string | null;
    updatedAt: string;
  };
  paths: Array<{
    id: string;
    title: string;
    status: PathStatus;
    updatedAt: string;
  }>;
  records: Array<{
    id: string;
    type: RecordType;
    content: string;
    happenedAt: string;
  }>;
};

const recordCategory: Partial<Record<RecordType, ProfileCategory>> = {
  milestone: "experience",
  belief: "belief",
  correction: "correction",
  achievement: "achievement",
};

export function projectExplicitProfileFacts(
  input: ProjectionInput,
): ProjectedProfileFact[] {
  const facts: ProjectedProfileFact[] = [];
  const lifeStage = input.profile.lifeStage?.trim();

  if (lifeStage) {
    facts.push({
      category: "life_stage",
      statement: `人生阶段：${lifeStage}`,
      normalizedTopic: "life-stage",
      classification: "user_fact",
      effectiveFrom: input.profile.updatedAt,
      source: { type: "profile", id: input.profile.id },
    });
  }

  input.paths.forEach((path) => {
    if (path.status !== "active" && path.status !== "completed") return;
    facts.push({
      category: path.status === "active" ? "active_path" : "completed_path",
      statement:
        path.status === "active"
          ? `正在走「${path.title}」`
          : `已完成「${path.title}」`,
      normalizedTopic: `path:${path.id}`,
      classification: "user_fact",
      effectiveFrom: path.updatedAt,
      source: { type: "path", id: path.id },
    });
  });

  input.records.forEach((record) => {
    const category = recordCategory[record.type];
    if (!category) return;
    facts.push({
      category,
      statement: record.content,
      normalizedTopic: `record:${record.id}`,
      classification: "user_fact",
      effectiveFrom: record.happenedAt,
      source: { type: "record", id: record.id },
    });
  });

  return facts;
}
