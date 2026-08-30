import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";

import { updatePathStatus } from "./actions";
import { PATH_TYPE_LABELS, type Path } from "./types";

export function PathCard({ path }: { path: Path }) {
  const currentStage = path.stages.find((stage) => stage.id === path.currentStageId);

  return (
    <article className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface-soft)] p-4 md:grid-cols-[minmax(0,1fr)_11rem_auto] md:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Tag status="success">{PATH_TYPE_LABELS[path.type]}</Tag>
          {path.templateKey && path.templateVersion ? <span className="text-xs text-[var(--text-secondary)]">官方模板 v{path.templateVersion}</span> : null}
        </div>
        <h3 className="mt-2 truncate text-lg font-semibold">
          <Link href={`/paths/${path.id}`} className="hover:text-[var(--brand-primary)] hover:underline">{path.title}</Link>
        </h3>
        <p className="mt-1 truncate text-sm text-[var(--text-secondary)]">{path.goal}</p>
      </div>
      <div>
        <p className="text-xs font-semibold text-[var(--text-secondary)]">当前阶段：</p>
        <p className="mt-1 truncate text-sm font-semibold">{currentStage?.title ?? "尚未设置"}</p>
      </div>
      <div className="flex items-center gap-2 md:justify-end">
        <Link href={`/paths/${path.id}`} aria-label={`打开${path.title}`} className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white">
          打开
        </Link>
        {path.status !== "completed" ? (
          <details className="relative">
            <summary className="flex min-h-10 cursor-pointer list-none items-center rounded-[var(--radius-control)] border border-[var(--border-strong)] px-3 text-sm font-semibold">管理</summary>
            <div className="mt-2 flex flex-wrap gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-2 md:absolute md:right-0 md:z-10 md:w-max">
              {path.status === "active" ? (
                <form action={updatePathStatus}>
                  <input type="hidden" name="pathId" value={path.id} />
                  <input type="hidden" name="status" value="paused" />
                  <Button type="submit" size="sm" variant="secondary" aria-label={`暂停 ${path.title}`}>暂停</Button>
                </form>
              ) : (
                <form action={updatePathStatus}>
                  <input type="hidden" name="pathId" value={path.id} />
                  <input type="hidden" name="status" value="active" />
                  <Button type="submit" size="sm" variant="secondary" aria-label={`继续 ${path.title}`}>继续</Button>
                </form>
              )}
              <form action={updatePathStatus}>
                <input type="hidden" name="pathId" value={path.id} />
                <input type="hidden" name="status" value="completed" />
                <Button type="submit" size="sm" variant="ghost" aria-label={`完成 ${path.title}`}>标记完成</Button>
              </form>
            </div>
          </details>
        ) : null}
      </div>
    </article>
  );
}
