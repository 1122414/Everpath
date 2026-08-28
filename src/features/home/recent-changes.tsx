import { RECORD_TYPE_LABELS } from "@/features/records/types";

import type { HomeChange } from "./types";

export function RecentChanges({ changes }: { changes: HomeChange[] }) {
  return (
    <section aria-labelledby="recent-changes-heading">
      <h2 id="recent-changes-heading" className="text-2xl font-semibold">最近发生在我身上的变化</h2>
      {changes.length ? (
        <ol className="mt-4 grid gap-3">
          {changes.map((change) => (
            <li key={`${change.kind}-${change.id}`} className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--brand-primary)]">
                {change.kind === "progression" ? "进境" : RECORD_TYPE_LABELS[change.type]}
              </p>
              <p className="mt-2 leading-7">
                {change.kind === "progression"
                  ? `${change.pathTitle} · ${change.targetStageTitle}：${change.reason}`
                  : change.content}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-[var(--text-secondary)]">最近还没有留下变化。</p>
      )}
    </section>
  );
}
