export type CompanionGrantProjection = { pathIds: string[]; dataTypes: Array<"path" | "records"> };
export type CompanionPathProjection = { id: string; title: string; goal: string; activeStage: string };
export type CompanionRecordProjection = { id: string; pathId: string; type: string; content: string; happenedAt: string };

export function buildCompanionContext(
  grant: CompanionGrantProjection,
  paths: CompanionPathProjection[],
  records: CompanionRecordProjection[],
) {
  const allowedPaths = new Set(grant.pathIds);
  return {
    paths: grant.dataTypes.includes("path") ? paths.filter((path) => allowedPaths.has(path.id)).map((path) => ({ ...path })) : [],
    records: grant.dataTypes.includes("records") ? records.filter((record) => allowedPaths.has(record.pathId)).map((record) => ({ ...record })) : [],
  };
}
