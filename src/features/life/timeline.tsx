import Link from "next/link";

import { groupLifeEventsByYear } from "./queries";
import { TimelineItem } from "./timeline-item";
import {
  LIFE_FILTER_LABELS,
  LIFE_FILTERS,
  type LifeEvent,
  type LifeFilter,
} from "./types";

export function Timeline({
  events,
  activeFilter,
  error,
}: {
  events: LifeEvent[];
  activeFilter: LifeFilter;
  error?: string;
}) {
  const groups = groupLifeEventsByYear(events, "Asia/Shanghai");

  return (
    <div className="grid gap-4">
      <nav aria-label="人生时间轴筛选" className="flex gap-1 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-1">
        {LIFE_FILTERS.map((filter) => (
          <Link
            key={filter}
            href={filter === "all" ? "/life" : `/life?type=${filter}`}
            aria-current={activeFilter === filter ? "page" : undefined}
            className={
              activeFilter === filter
                ? "flex min-h-10 shrink-0 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white"
                : "flex min-h-10 shrink-0 items-center rounded-[var(--radius-control)] px-4 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-surface-soft)]"
            }
          >
            {LIFE_FILTER_LABELS[filter]}
          </Link>
        ))}
      </nav>

      <div className="min-h-0 lg:max-h-[calc(100dvh-13rem)] lg:overflow-y-auto lg:pr-2">
      {error ? (
        <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] p-4 text-[var(--danger)]">{error}</p>
      ) : groups.length ? (
        <div className="grid gap-6">
          {groups.map((group) => (
          <section key={group.year} aria-labelledby={`year-${group.year}`}>
            <h2 id={`year-${group.year}`} className="text-2xl font-semibold">{group.year}</h2>
            <ol className="mt-3 grid gap-3 border-l border-[var(--border-strong)] pl-4">
              {group.events.map((event) => <TimelineItem key={event.id} event={event} />)}
            </ol>
          </section>
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] p-8 text-center">
          <p className="font-semibold">这个筛选下还没有人生变化</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">节点、进境、信念、修正与成就会按发生日期出现在这里。</p>
        </div>
      )}
      </div>
    </div>
  );
}
