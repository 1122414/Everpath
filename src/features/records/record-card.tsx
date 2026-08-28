import { Tag } from "@/components/ui/tag";

import { RECORD_TYPE_LABELS, type LifeRecord, type RecordType } from "./types";

const tagStatus: Record<RecordType, "success" | "milestone" | "belief" | "correction"> = {
  trace: "success",
  milestone: "milestone",
  belief: "belief",
  correction: "correction",
  achievement: "milestone",
};

export function RecordCard({ record }: { record: LifeRecord }) {
  return (
    <article className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tag status={tagStatus[record.type]}>{RECORD_TYPE_LABELS[record.type]}</Tag>
        <time dateTime={record.happenedAt} className="text-xs text-[var(--text-secondary)]">
          {new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeZone: "Asia/Shanghai" }).format(
            new Date(record.happenedAt),
          )}
        </time>
      </div>
      <p className="mt-3 leading-7">{record.content}</p>
      {record.paths.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {record.paths.map((path) => <Tag key={path.id}>{path.title}</Tag>)}
        </div>
      ) : (
        <p className="mt-3 text-xs text-[var(--text-secondary)]">未关联 Path</p>
      )}
    </article>
  );
}
