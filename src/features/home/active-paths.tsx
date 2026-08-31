import Link from "next/link";

import type { HomePath } from "./types";

export function ActivePaths({ paths }: { paths: HomePath[] }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5" aria-labelledby="active-paths-heading">
      <div className="flex items-center justify-between gap-4">
        <h2 id="active-paths-heading" className="text-lg font-semibold">正在走的 Path</h2>
        <Link href="/paths" className="text-sm font-semibold text-[var(--brand-primary)]">查看全部</Link>
      </div>
      {paths.length ? (
        <div className="mt-3 grid gap-2">
          {paths.slice(0, 2).map((path) => (
            <Link key={path.id} href={`/paths/${path.id}`} className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] px-4 py-3 hover:text-[var(--brand-primary)]">
              <h3 className="truncate font-semibold">{path.title}</h3>
              <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                当前阶段：{path.currentStageTitle ?? "尚未设置"}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-3 rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-4">
          <p className="font-semibold">还没有正在走的 Path</p>
          <Link href="/paths/new" className="mt-3 inline-block text-sm font-semibold text-[var(--brand-primary)]">建立第一条路径</Link>
        </div>
      )}
    </section>
  );
}
