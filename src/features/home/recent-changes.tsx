import { RECORD_TYPE_LABELS } from "@/features/records/types";

import type { HomeChange } from "./types";

export function RecentChanges({ changes }: { changes: HomeChange[] }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5" aria-labelledby="recent-changes-heading">
      <h2 id="recent-changes-heading" className="text-lg font-semibold">最近变化</h2>
      {changes.length ? (
        <ol className="mt-3 grid gap-2">
          {changes.slice(0, 2).map((change) => (
            <li key={`${change.kind}-${change.id}`} className="border-l-2 border-[var(--brand-primary)] py-1 pl-3">
              <p className="text-xs font-semibold text-[var(--brand-primary)]">
                {change.kind === "progression" ? "进境" : RECORD_TYPE_LABELS[change.type]}
              </p>
              <p className="mt-1 line-clamp-2 text-sm leading-6">
                {change.kind === "progression"
                  ? `${change.pathTitle} · ${change.targetStageTitle}：${change.reason}`
                  : change.content}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-[var(--text-secondary)]">最近还没有留下变化。</p>
      )}
    </section>
  );
}
