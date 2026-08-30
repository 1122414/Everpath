import { Tag } from "@/components/ui/tag";

import { LIFE_FILTER_LABELS, type LifeEvent, type LifeEventKind } from "./types";

const statuses: Record<LifeEventKind, "milestone" | "success" | "belief" | "correction"> = {
  milestone: "milestone",
  progression: "milestone",
  belief: "belief",
  correction: "correction",
  achievement: "success",
};

export function TimelineItem({ event }: { event: LifeEvent }) {
  return (
    <li className="relative grid gap-2 before:absolute before:-left-[1.22rem] before:top-5 before:size-2 before:rounded-full before:bg-[var(--brand-primary)] sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-3">
      <time dateTime={event.happenedAt} className="pt-3 text-xs font-semibold text-[var(--text-secondary)]">
        {new Intl.DateTimeFormat("zh-CN", {
          month: "long",
          day: "numeric",
          timeZone: "Asia/Shanghai",
        }).format(new Date(event.happenedAt))}
      </time>
      <article className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tag status={statuses[event.kind]}>{LIFE_FILTER_LABELS[event.kind]}</Tag>
          {event.pathTags[0] ? <span className="truncate text-xs text-[var(--text-secondary)]">{event.pathTags[0].title}</span> : null}
        </div>
        {event.kind === "progression" && event.targetStageTitle ? (
          <p className="mt-2 font-semibold">进入“{event.targetStageTitle}”</p>
        ) : null}
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">{event.content}</p>
      </article>
    </li>
  );
}
