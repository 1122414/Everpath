import Link from "next/link";

import type { LifeEvent } from "./types";

const monthLabels = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];

function datePart(value: string, type: "year" | "month") {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date(value));
  return Number(parts.find((part) => part.type === type)?.value ?? 0);
}

export function YearChapter({ events }: { events: LifeEvent[] }) {
  const ordered = [...events].sort((a, b) => new Date(b.happenedAt).getTime() - new Date(a.happenedAt).getTime());
  const latestYear = ordered[0] ? datePart(ordered[0].happenedAt, "year") : null;
  const months = [...new Set(ordered.map((event) => datePart(event.happenedAt, "month")))]
    .filter((month) => month >= 1 && month <= 12);
  const latestStage = ordered.find((event) => event.kind === "progression" && event.targetStageTitle)?.targetStageTitle;

  return (
    <aside className="grid content-start gap-4 lg:sticky lg:top-24" aria-labelledby="year-chapter-heading">
      <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
        <p className="text-xs font-semibold text-[var(--brand-primary)]">年份章节</p>
        <h2 id="year-chapter-heading" className="mt-1 text-xl font-semibold">{latestYear ? `${latestYear} 年` : "暂无章节"}</h2>
        {months.length ? (
          <ol className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {months.map((month) => (
              <li key={month} className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] px-3 py-2 font-semibold">
                {monthLabels[month - 1]}
              </li>
            ))}
          </ol>
        ) : <p className="mt-3 text-sm text-[var(--text-secondary)]">留下记录后，这里会形成月份索引。</p>}
      </section>

      <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
        <p className="text-xs font-semibold text-[var(--text-secondary)]">最近进入的阶段</p>
        <p className="mt-2 font-semibold">{latestStage ?? "尚无阶段变化"}</p>
        <Link href="/now" className="mt-4 inline-flex min-h-10 items-center text-sm font-semibold text-[var(--brand-primary)]">回到此刻 →</Link>
      </section>
    </aside>
  );
}
