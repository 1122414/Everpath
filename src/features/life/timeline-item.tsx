import { ArrowUpRight, Flag, Lightbulb, RefreshCcw, Trophy } from "lucide-react";

import { Tag } from "@/components/ui/tag";

import { LIFE_FILTER_LABELS, type LifeEvent, type LifeEventKind } from "./types";

const icons = {
  milestone: Flag,
  progression: ArrowUpRight,
  belief: Lightbulb,
  correction: RefreshCcw,
  achievement: Trophy,
};

const statuses: Record<LifeEventKind, "milestone" | "success" | "belief" | "correction"> = {
  milestone: "milestone",
  progression: "milestone",
  belief: "belief",
  correction: "correction",
  achievement: "success",
};

export function TimelineItem({ event }: { event: LifeEvent }) {
  const Icon = icons[event.kind];
  return (
    <li className="grid grid-cols-[auto_1fr] gap-4">
      <span className="grid size-10 place-items-center rounded-full bg-[var(--bg-surface)] shadow-[var(--shadow-control)]">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <article className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tag status={statuses[event.kind]}>{LIFE_FILTER_LABELS[event.kind]}</Tag>
          <time dateTime={event.happenedAt} className="text-xs text-[var(--text-secondary)]">
            {new Intl.DateTimeFormat("zh-CN", {
              month: "long",
              day: "numeric",
              timeZone: "Asia/Shanghai",
            }).format(new Date(event.happenedAt))}
          </time>
        </div>
        {event.kind === "progression" && event.targetStageTitle ? (
          <p className="mt-3 font-semibold">进入“{event.targetStageTitle}”</p>
        ) : null}
        <p className="mt-2 leading-7 text-[var(--text-secondary)]">{event.content}</p>
        {event.pathTags.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {event.pathTags.map((path) => <Tag key={path.id}>{path.title}</Tag>)}
          </div>
        ) : null}
      </article>
    </li>
  );
}
