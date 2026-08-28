import { Check, Circle, CircleDot } from "lucide-react";

import type { Path } from "./types";

export function StageRoute({ path }: { path: Path }) {
  const currentIndex = path.stages.findIndex((stage) => stage.id === path.currentStageId);

  return (
    <ol className="grid gap-3" aria-label="Path 阶段路线">
      {path.stages.map((stage, index) => {
        const state = index < currentIndex ? "completed" : index === currentIndex ? "current" : "upcoming";
        const stateLabel =
          state === "completed" ? "已完成" : state === "current" ? "当前阶段" : "未开始";
        const Icon = state === "completed" ? Check : state === "current" ? CircleDot : Circle;

        return (
          <li
            key={stage.id}
            className="grid grid-cols-[auto_1fr] gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4"
          >
            <span
              className={
                state === "current"
                  ? "grid size-8 place-items-center rounded-full bg-[var(--brand-primary)] text-white"
                  : state === "completed"
                    ? "grid size-8 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-primary)]"
                    : "grid size-8 place-items-center rounded-full border border-[var(--border-strong)] text-[var(--text-secondary)]"
              }
            >
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{stage.position}. {stage.title}</h3>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">{stateLabel}</span>
              </div>
              {stage.description ? (
                <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{stage.description}</p>
              ) : null}
              {stage.completionCriteria ? (
                <p className="mt-2 text-sm leading-6">
                  <span className="font-semibold">进境依据：</span>{stage.completionCriteria}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
