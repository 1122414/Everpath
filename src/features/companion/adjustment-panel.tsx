"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { createAdjustmentProposal, decideAdjustmentProposal } from "./actions";
import type { AdjustmentProposal, StallInsight } from "./types";

export function AdjustmentPanel({
  pathId,
  insight,
  proposals,
}: {
  pathId: string;
  insight: StallInsight | null;
  proposals: AdjustmentProposal[];
}) {
  const pending = proposals.find((proposal) => proposal.status === "pending");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function createProposal(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createAdjustmentProposal(formData);
      if (!result.ok) return setError(result.message);
      setStatus("调整提案已生成，等待你的决定。");
    });
  }

  function decide(decision: "accepted" | "rejected", formData: FormData) {
    formData.set("decision", decision);
    setError(null);
    startTransition(async () => {
      const result = await decideAdjustmentProposal(formData);
      if (!result.ok) return setError(result.message);
      setStatus(decision === "accepted" ? "路线已更新并保留旧版本。" : "已记录暂不采用，路线没有改变。");
    });
  }

  if (!pending) {
    if (!insight) return null;
    return (
      <form action={createProposal} className="grid gap-3 rounded-[var(--radius-control)] bg-[var(--bg-surface)] p-4">
        <input type="hidden" name="pathId" value={pathId} />
        <p className="text-sm leading-6 text-[var(--text-secondary)]">先生成可比较的前后草案；这一步不会修改路线。</p>
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        {status ? <p role="status" className="text-sm font-semibold text-[var(--brand-primary)]">{status}</p> : null}
        <div><Button type="submit" variant="secondary" loading={isPending}>生成路线调整提案</Button></div>
      </form>
    );
  }

  const beforeTitles = new Set(pending.before.stages.map((stage) => stage.title));
  const inserted = pending.after.stages.filter((stage) => !beforeTitles.has(stage.title));
  const changedCurrent = pending.after.stages[pending.after.currentStagePosition - 1];
  return (
    <section className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--brand-primary)] bg-[var(--bg-surface)] p-4 sm:p-5" aria-labelledby="adjustment-draft-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">尚未应用 · 可拒绝</p>
        <h3 id="adjustment-draft-heading" className="mt-1 text-xl font-semibold">路线调整草案</h3>
      </div>
      <p className="text-sm leading-6 text-[var(--text-secondary)]">{pending.rationale}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-3">
          <p className="text-sm font-semibold">调整前</p>
          <p className="mt-1 text-sm">{pending.before.stages.map((stage) => stage.title).join(" → ")}</p>
        </div>
        <div className="rounded-[var(--radius-control)] bg-[var(--brand-soft)] p-3">
          <p className="text-sm font-semibold">调整后</p>
          {inserted.length
            ? inserted.map((stage) => <p key={stage.title} className="mt-1 text-sm">新增：{stage.title}</p>)
            : <p className="mt-1 text-sm">调整：{changedCurrent.title}</p>}
        </div>
      </div>
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {status ? <p role="status" className="text-sm font-semibold text-[var(--brand-primary)]">{status}</p> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <form action={(formData) => decide("accepted", formData)}>
          <input type="hidden" name="proposalId" value={pending.id} />
          <input type="hidden" name="pathId" value={pathId} />
          <Button type="submit" loading={isPending}>接受并更新路线</Button>
        </form>
        <form action={(formData) => decide("rejected", formData)}>
          <input type="hidden" name="proposalId" value={pending.id} />
          <input type="hidden" name="pathId" value={pathId} />
          <Button type="submit" variant="secondary" disabled={isPending}>暂不采用</Button>
        </form>
      </div>
    </section>
  );
}
