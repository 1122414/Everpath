import Link from "next/link";

import { PathCard } from "./path-card";
import { PATH_STATUS_LABELS, PATH_STATUSES, type Path } from "./types";

export function PathList({ paths }: { paths: Path[] }) {
  if (paths.length === 0) {
    return (
      <section className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-soft)] px-6 py-12 text-center">
        <h2 className="text-2xl font-semibold">还没有 Path</h2>
        <p className="mx-auto mt-3 max-w-lg leading-7 text-[var(--text-secondary)]">
          从一个真实目标开始，把它拆成属于你的阶段，而不是套用统一进度。
        </p>
        <Link
          href="/paths/new"
          className="mt-6 inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-5 text-sm font-semibold text-white"
        >
          建立第一条路径
        </Link>
      </section>
    );
  }

  return (
    <div className="grid gap-10">
      {PATH_STATUSES.map((status) => {
        const grouped = paths.filter((path) => path.status === status);
        return (
          <section key={status} aria-labelledby={`paths-${status}`}>
            <div className="flex items-center gap-3">
              <h2 id={`paths-${status}`} className="text-2xl font-semibold">
                {PATH_STATUS_LABELS[status]}
              </h2>
              <span className="text-sm text-[var(--text-secondary)]">{grouped.length}</span>
            </div>
            {grouped.length ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {grouped.map((path) => <PathCard key={path.id} path={path} />)}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--text-secondary)]">这一组暂时为空。</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
