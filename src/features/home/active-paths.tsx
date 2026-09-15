import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PathIcon } from "@/features/paths/path-icon";

import type { HomePath } from "./types";

export function ActivePaths({ paths, hasFocusedPath = false }: { paths: HomePath[]; hasFocusedPath?: boolean }) {
  return (
    <section aria-labelledby="active-paths-heading" className="home-path-directory">
      <div className="flex items-center justify-between gap-4">
        <h2 id="active-paths-heading" className="text-3xl font-semibold">我的路径</h2>
      </div>
      {paths.length ? (
        <div className="mt-4 grid">
          {paths.map((path) => (
            <Link key={path.id} href={`/paths/${path.id}`} className="home-path-row">
              <PathIcon title={path.title} />
              <div>
              <h3 className="text-lg font-semibold">{path.title}</h3>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                当前阶段：{path.currentStageTitle ?? "尚未设置"}
              </p>
              </div>
              <ChevronRight aria-hidden="true" size={22} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="directory-empty">
          <p className="font-semibold">{hasFocusedPath ? "当前正在专注这一条路。" : "还没有正在走的 Path"}</p>
          {!hasFocusedPath ? <Link href="/paths/new" className="mt-3 inline-block text-sm font-semibold text-[var(--brand-primary)]">建立第一条路径</Link> : null}
        </div>
      )}
      <Link href="/paths" className="mt-8 block ink-link">查看全部路径 →</Link>
      <Link href="/paths/new" className="mt-4 block text-[var(--text-secondary)]">＋ 建立路径</Link>
    </section>
  );
}
