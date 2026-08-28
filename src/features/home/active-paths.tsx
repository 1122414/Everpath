import Link from "next/link";

import type { HomePath } from "./types";

export function ActivePaths({ paths }: { paths: HomePath[] }) {
  return (
    <section aria-labelledby="active-paths-heading">
      <div className="flex items-center justify-between gap-4">
        <h2 id="active-paths-heading" className="text-2xl font-semibold">正在走的 Path</h2>
        <Link href="/paths" className="text-sm font-semibold text-[var(--brand-primary)]">查看全部</Link>
      </div>
      {paths.length ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {paths.map((path) => (
            <Link key={path.id} href={`/paths/${path.id}`} className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 hover:border-[var(--brand-primary)]">
              <h3 className="text-lg font-semibold">{path.title}</h3>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                当前阶段：{path.currentStageTitle ?? "尚未设置"}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] p-6">
          <p className="font-semibold">还没有正在走的 Path</p>
          <Link href="/paths/new" className="mt-3 inline-block text-sm font-semibold text-[var(--brand-primary)]">建立第一条路径</Link>
        </div>
      )}
    </section>
  );
}
