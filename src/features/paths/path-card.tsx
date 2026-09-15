import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PathIcon } from "./path-icon";

import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";

import { updatePathStatus } from "./actions";
import { PATH_STATUS_LABELS, PATH_TYPE_LABELS, type Path } from "./types";

export function PathCard({ path }: { path: Path }) {
  const currentStage = path.stages.find((stage) => stage.id === path.currentStageId);

  return (
    <article className="paper-path-row">
      <PathIcon title={path.title} className="paper-path-icon" size={32} />
      <div className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="mt-3 text-xl font-semibold">
            <Link href={`/paths/${path.id}`} className="hover:text-[var(--brand-primary)]">
              {path.title}
            </Link>
          </h3>
          {path.templateKey && path.templateVersion ? (
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Everpath 官方模板 · v{path.templateVersion}
            </p>
          ) : null}
        </div>
      </div>
      <p className="mt-4 text-sm">
        当前阶段：<strong>{currentStage?.title ?? "尚未设置"}</strong>
      </p>
      <details className="path-row-management">
        <summary>管理路径</summary>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">{path.goal}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Tag status="success">{PATH_TYPE_LABELS[path.type]}</Tag>
          <span className="text-xs text-[var(--text-secondary)]">{PATH_STATUS_LABELS[path.status]}</span>
        </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {path.status === "active" ? (
          <form action={updatePathStatus}>
            <input type="hidden" name="pathId" value={path.id} />
            <input type="hidden" name="status" value="paused" />
            <Button type="submit" size="sm" variant="secondary" aria-label={`暂停 ${path.title}`}>
              暂停
            </Button>
          </form>
        ) : null}
        {path.status === "paused" ? (
          <form action={updatePathStatus}>
            <input type="hidden" name="pathId" value={path.id} />
            <input type="hidden" name="status" value="active" />
            <Button type="submit" size="sm" variant="secondary" aria-label={`继续 ${path.title}`}>
              继续
            </Button>
          </form>
        ) : null}
        {path.status !== "completed" ? (
          <form action={updatePathStatus}>
            <input type="hidden" name="pathId" value={path.id} />
            <input type="hidden" name="status" value="completed" />
            <Button type="submit" size="sm" variant="ghost" aria-label={`完成 ${path.title}`}>
              标记完成
            </Button>
          </form>
        ) : null}
      </div>
      </details>
      </div>
      <Link href={`/paths/${path.id}`} aria-label={`查看 ${path.title}`} className="path-row-arrow"><ChevronRight size={24} /></Link>
    </article>
  );
}
