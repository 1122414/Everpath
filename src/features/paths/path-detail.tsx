import { Tag } from "@/components/ui/tag";

import { PATH_TYPE_LABELS, type Path, type ProgressionEvent, type TraceRecord } from "./types";
import { ProgressionDialog } from "./progression-dialog";
import { StageRoute } from "./stage-route";
import { TraceForm } from "./trace-form";
import { RoutePlanner } from "@/features/companion/route-planner";
import { NextActionsPanel } from "@/features/companion/next-actions-panel";
import { ResourcePanel } from "@/features/companion/resource-panel";
import { StallInsightCard } from "@/features/companion/stall-insight-card";
import { detectRepeatedStall } from "@/features/companion/stall";
import { tracesForCurrentStage } from "@/features/companion/stall";
import { AdjustmentPanel } from "@/features/companion/adjustment-panel";
import { RouteHistory } from "@/features/companion/route-history";
import type { AdjustmentProposal, RouteVersionSummary } from "@/features/companion/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Shanghai",
  }).format(new Date(value));
}

export function PathDetail({
  path,
  traces,
  progressionEvents,
  proposals = [],
  versions = [],
}: {
  path: Path;
  traces: TraceRecord[];
  progressionEvents: ProgressionEvent[];
  proposals?: AdjustmentProposal[];
  versions?: RouteVersionSummary[];
}) {
  const currentIndex = path.stages.findIndex((stage) => stage.id === path.currentStageId);
  const currentStage = path.stages[currentIndex];
  const nextStage = path.stages[currentIndex + 1];
  const stageById = new Map(path.stages.map((stage) => [stage.id, stage]));
  const stallInsight = detectRepeatedStall(
    tracesForCurrentStage(path, traces, progressionEvents),
  );

  return (
    <div className="grid gap-8">
      <header>
        <Tag status="success">{PATH_TYPE_LABELS[path.type]}</Tag>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">{path.title}</h1>
        {path.templateKey && path.templateVersion ? (
          <p className="mt-2 text-sm font-semibold text-[var(--brand-primary)]">
            Everpath 官方模板 · {path.templateKey} · v{path.templateVersion}
          </p>
        ) : null}
        <p className="mt-3 max-w-3xl text-lg leading-8 text-[var(--text-secondary)]">{path.goal}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8" aria-labelledby="stage-route-heading">
          <h2 id="stage-route-heading" className="mb-4 text-2xl font-semibold">完整阶段路线</h2>
          <StageRoute path={path} />
        </section>
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <p className="text-sm font-semibold text-[var(--brand-primary)]">当前阶段</p>
            <h2 className="mt-2 text-2xl font-semibold">{currentStage?.title ?? "尚未设置"}</h2>
            {currentStage?.description ? (
              <p className="mt-3 leading-7 text-[var(--text-secondary)]">{currentStage.description}</p>
            ) : null}
            <div className="mt-5">
              {nextStage ? (
                <ProgressionDialog pathId={path.id} targetStage={nextStage} traces={traces} />
              ) : (
                <p className="text-sm font-semibold text-[var(--gold-600)]">这条 Path 已抵达最后阶段。</p>
              )}
            </div>
          </div>
        </aside>
      </div>

      <section aria-labelledby="companion-heading" className="grid gap-5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--brand-soft)] p-5 sm:p-6">
        <div>
          <p className="text-sm font-semibold text-[var(--brand-primary)]">伴行 · 可选建议</p>
          <h2 id="companion-heading" className="mt-1 text-2xl font-semibold">结合这条 Path 想下一步</h2>
        </div>
        <RoutePlanner
          pathId={path.id}
          pathTitle={path.title}
          currentGoal={path.goal}
          currentStagePosition={Math.max(1, currentIndex + 1)}
        />
        <NextActionsPanel pathId={path.id} />
        <ResourcePanel pathId={path.id} />
        <StallInsightCard insight={stallInsight} />
        <AdjustmentPanel pathId={path.id} insight={stallInsight} proposals={proposals} />
        <RouteHistory proposals={proposals} versions={versions} />
      </section>

      <section aria-labelledby="traces-heading" className="grid gap-5">
        <h2 id="traces-heading" className="text-2xl font-semibold">足迹</h2>
        <TraceForm pathId={path.id} />
        {traces.length ? (
          <ol className="grid gap-3">
            {traces.map((trace) => (
              <li key={trace.id} className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                <p className="leading-7">{trace.content}</p>
                <time dateTime={trace.happenedAt} className="mt-2 block text-xs text-[var(--text-secondary)]">
                  {formatDate(trace.happenedAt)}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-6">
            <h3 className="font-semibold">还没有足迹</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">记录一次真实发生的行动、进步或退步。</p>
          </div>
        )}
      </section>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="text-2xl font-semibold">进境历史</h2>
        {progressionEvents.length ? (
          <ol className="mt-4 grid gap-3">
            {progressionEvents.map((event) => (
              <li key={event.id} className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                <p className="font-semibold">
                  {event.fromStageTitle ?? stageById.get(event.fromStageId)?.title} → {event.targetStageTitle ?? stageById.get(event.targetStageId)?.title}
                </p>
                <p className="mt-2 leading-7 text-[var(--text-secondary)]">{event.reason}</p>
                <time dateTime={event.happenedAt} className="mt-2 block text-xs text-[var(--text-secondary)]">
                  {formatDate(event.happenedAt)}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-[var(--text-secondary)]">还没有进境记录。</p>
        )}
      </section>
    </div>
  );
}
