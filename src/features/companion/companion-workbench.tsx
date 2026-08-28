import type { Path } from "@/features/paths/types";

import { AdjustmentPanel } from "./adjustment-panel";
import { NextActionsPanel } from "./next-actions-panel";
import { ResourcePanel } from "./resource-panel";
import { RouteHistory } from "./route-history";
import { RoutePlanner } from "./route-planner";
import { StallInsightCard } from "./stall-insight-card";
import type { AdjustmentProposal, RouteVersionSummary, StallInsight } from "./types";

export function CompanionWorkbench({
  path,
  insight,
  proposals,
  versions,
}: {
  path: Path;
  insight: StallInsight | null;
  proposals: AdjustmentProposal[];
  versions: RouteVersionSummary[];
}) {
  const currentIndex = path.stages.findIndex((stage) => stage.id === path.currentStageId);

  return (
    <section
      aria-labelledby="companion-workbench-heading"
      className="grid gap-5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--brand-soft)] p-4 sm:p-6 lg:grid-cols-12"
    >
      <header className="lg:col-span-12">
        <p className="text-sm font-semibold text-[var(--brand-primary)]">伴行 · 建议始终由你决定</p>
        <h2 id="companion-workbench-heading" className="mt-1 text-2xl font-semibold">伴行工作台</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-secondary)]">
          先选一个这次能完成的行动；需要时再查看资源、重做规划或处理反复出现的阻力。
        </p>
      </header>

      <section aria-label="优先行动" className="grid content-start gap-5 lg:col-span-7">
        <NextActionsPanel pathId={path.id} />
        <StallInsightCard insight={insight} />
        <AdjustmentPanel pathId={path.id} insight={insight} proposals={proposals} />
      </section>

      <aside aria-label="规划与资源" className="grid content-start gap-5 lg:col-span-5">
        <ResourcePanel pathId={path.id} />
        <div className="rounded-[var(--radius-control)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <RoutePlanner
            pathId={path.id}
            pathTitle={path.title}
            currentGoal={path.goal}
            currentStagePosition={Math.max(1, currentIndex + 1)}
          />
        </div>
      </aside>

      <div className="lg:col-span-12">
        <RouteHistory proposals={proposals} versions={versions} />
      </div>
    </section>
  );
}
