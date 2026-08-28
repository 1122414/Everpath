import type { AdjustmentProposal, RouteVersionSummary } from "./types";

const SOURCE_LABELS: Record<RouteVersionSummary["source"], string> = {
  replanning: "AI 路线规划",
  template: "官方模板",
  adjustment: "路线调整",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: "Asia/Shanghai",
  }).format(new Date(value));
}

export function RouteHistory({
  proposals,
  versions,
}: {
  proposals: AdjustmentProposal[];
  versions: RouteVersionSummary[];
}) {
  if (!proposals.length && !versions.length) return null;
  return (
    <section className="grid gap-4 rounded-[var(--radius-control)] bg-[var(--bg-surface)] p-4 sm:p-5" aria-labelledby="route-history-heading">
      <h3 id="route-history-heading" className="text-xl font-semibold">路线版本与提案历史</h3>
      {proposals.length ? (
        <ol className="grid gap-2">
          {proposals.map((proposal) => (
            <li key={proposal.id} className="rounded-[var(--radius-control)] border border-[var(--border)] p-3 text-sm">
              <p className="font-semibold">
                {proposal.status === "rejected" ? "已拒绝 · 路线未改变" : proposal.status === "accepted" ? `已接受 · 版本 ${proposal.acceptedVersionNumber}` : "等待决定"}
              </p>
              <p className="mt-1">{proposal.operation}</p>
              <time className="mt-1 block text-[var(--text-secondary)]">{formatDate(proposal.decidedAt ?? proposal.createdAt)}</time>
            </li>
          ))}
        </ol>
      ) : null}
      {versions.length ? (
        <ol className="grid gap-2">
          {versions.map((version) => (
            <li key={version.versionNumber} className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-3 text-sm">
              <p className="font-semibold">版本 {version.versionNumber} · {SOURCE_LABELS[version.source]}</p>
              <p className="mt-1">{version.reason}</p>
              <time className="mt-1 block text-[var(--text-secondary)]">{formatDate(version.createdAt)}</time>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
