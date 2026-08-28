import { Tag } from "@/components/ui/tag";

import { WORLD_PRESET_LABELS, type WorldlineSession } from "./types";

const SOURCE_LABELS = {
  profile: "Profile",
  path: "Path",
  record: "人生记录",
} as const;

export function WorldlineResult({ session }: { session: WorldlineSession }) {
  return (
    <article className="grid gap-6 rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--violet-100)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tag status="worldline">{WORLD_PRESET_LABELS[session.presetWorld]}</Tag>
        <time className="text-xs text-[var(--text-secondary)]" dateTime={session.createdAt}>
          {new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium" }).format(
            new Date(session.createdAt),
          )}
        </time>
      </div>

      <section aria-labelledby="worldline-role-heading">
        <h2 id="worldline-role-heading" className="text-sm font-semibold text-[var(--violet-600)]">
          这个世界中的你
        </h2>
        <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">{session.role}</p>
      </section>

      <section aria-labelledby="worldline-explanation-heading">
        <h2 id="worldline-explanation-heading" className="text-lg font-semibold">
          为什么会这样
        </h2>
        <p className="mt-2 leading-7 text-[var(--text-secondary)]">{session.explanation}</p>
      </section>

      <section
        aria-labelledby="worldline-references-heading"
        data-testid="worldline-real-references"
        className="rounded-[var(--radius-control)] border border-[var(--violet-200)] bg-[var(--bg-surface)] p-4"
      >
        <h2 id="worldline-references-heading" className="text-lg font-semibold">
          参考了现实中的
        </h2>
        <ul className="mt-3 grid gap-3">
          {session.realReferences.map((reference) => (
            <li key={`${reference.sourceType}-${reference.sourceId}`} className="text-sm leading-6">
              <span className="mr-2 font-semibold text-[var(--violet-600)]">
                {SOURCE_LABELS[reference.sourceType]}
              </span>
              {reference.summary}
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="worldline-simulation-heading"
        data-testid="worldline-fiction"
        className="border-l-4 border-[var(--violet-600)] pl-4"
      >
        <h2 id="worldline-simulation-heading" className="text-lg font-semibold">
          短推演
        </h2>
        <p className="mt-2 leading-8 text-[var(--text-primary)]">{session.simulation}</p>
        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          以上是一次虚构推演，不会写回你的真实人生档案。
        </p>
      </section>
    </article>
  );
}
