import type { StallInsight } from "./types";

export function StallInsightCard({ insight }: { insight: StallInsight | null }) {
  if (!insight) return null;

  return (
    <section className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--gold-500)] bg-[var(--bg-surface)] p-4 sm:p-5" aria-labelledby="stall-insight-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--gold-700)]">可解释提示 · 不是诊断</p>
        <h3 id="stall-insight-heading" className="mt-1 text-xl font-semibold">{insight.neutralLabel}</h3>
      </div>
      <div>
        <p className="text-sm font-semibold">为什么提出调整</p>
        <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{insight.rationale}</p>
      </div>
      <div>
        <p className="text-sm font-semibold">支持这次提示的足迹</p>
        <ul className="mt-2 grid gap-2">
          {insight.evidence.map((trace) => (
            <li key={trace.id} className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] px-3 py-2 text-sm leading-6">
              {trace.content}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-sm font-semibold">可考虑的恢复操作</p>
        <p className="mt-1 text-sm leading-6">{insight.operation}</p>
      </div>
      <p className="text-sm leading-6 text-[var(--text-secondary)]">{insight.uncertainty}</p>
    </section>
  );
}
