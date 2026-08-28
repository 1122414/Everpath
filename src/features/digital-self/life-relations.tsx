"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { reviewLifeRelation, type ProfileActionResult } from "./actions";
import { requestLifeRelationCandidates } from "./api-client";
import { LIFE_RELATION_TYPES, type LifeRelation, type LifeRelationNode } from "./types";

const typeLabels = { preceded: "随后", influenced: "可能影响", supported: "支持", challenged: "挑战", revised: "促成修正" } as const;
const statusLabels = { proposed: "待核对", confirmed: "已确认", rejected: "已拒绝", corrected: "已纠正" } as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(new Date(value));
}
function nodeHref(node: LifeRelationNode) {
  if (node.type === "record" || node.type === "progression_event") return "/life";
  if (node.type === "path") return `/paths/${node.id}`;
  if (node.type === "path_stage") return "/paths";
  return "/now";
}

export function LifeRelations({ relations, loadError = false }: { relations: LifeRelation[]; loadError?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  function run(action: () => Promise<ProfileActionResult>) {
    setError(null); setStatus(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setError(result.message);
      setStatus("人生关系已更新，原关系与审阅历史仍保留。"); router.refresh();
    });
  }
  function review(relation: LifeRelation, decision: "confirm" | "reject" | "correct", formData: FormData) {
    formData.set("relationId", relation.id); formData.set("decision", decision); formData.set("expectedUpdatedAt", relation.updatedAt);
    if (decision !== "correct") { formData.set("correctedRelationType", ""); formData.set("correctedStatement", ""); }
    run(() => reviewLifeRelation(formData));
  }
  function generate() {
    setError(null); setStatus(null);
    startTransition(async () => {
      try { const result = await requestLifeRelationCandidates(); setStatus(result.createdIds.length ? `已生成 ${result.createdIds.length} 条待核对关系。` : "现有证据暂未形成新的关系建议。"); router.refresh(); }
      catch { setError("人生关系建议生成失败，请稍后重试。"); }
    });
  }
  return <section className="grid gap-6" aria-labelledby="life-relations-heading">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm font-semibold text-[var(--brand-primary)]">Digital Self · 有依据的连接</p><h2 id="life-relations-heading" className="mt-2 text-2xl font-semibold">人生关系</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">关系以文字和来源呈现；相关性不会被写成已证明的因果。</p></div>
      <Button type="button" variant="secondary" loading={isPending} onClick={generate}>生成待核对关系</Button>
    </div>
    {loadError ? <p role="alert" className="rounded-[var(--radius-control)] border border-[var(--danger)] p-4 text-sm text-[var(--danger)]">人生关系暂时无法读取；其他 Digital Self 内容仍可使用。</p> : null}
    {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
    {status ? <p role="status" className="text-sm font-semibold text-[var(--brand-primary)]">{status}</p> : null}
    {!relations.length && !loadError ? <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-5"><p className="font-semibold">还没有可核对的人生关系</p><p className="mt-2 text-sm text-[var(--text-secondary)]">留下记录、信念版本和 Path 后，可以在本地生成建议。</p></div> :
      <div className="grid gap-4">{relations.map((relation) => <article key={relation.id} className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap gap-2 text-xs font-semibold"><span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[var(--brand-primary)]">{typeLabels[relation.relationType]}</span><span className="rounded-full border border-[var(--border-strong)] px-2.5 py-1">{statusLabels[relation.status]}</span></div>
        <p className="text-base leading-7">{relation.statement}</p>
        <div className="grid gap-2 text-sm text-[var(--text-secondary)] sm:grid-cols-2"><p>起点：{relation.from.label} · {formatDate(relation.from.happenedAt)}</p><p>终点：{relation.to.label} · {formatDate(relation.to.happenedAt)}</p></div>
        <div className="grid gap-1.5">{relation.evidence.map((item) => <Link key={`${item.type}-${item.id}`} href={nodeHref(item)} className="text-sm underline underline-offset-4">依据：{item.label}</Link>)}</div>
        {relation.status === "proposed" ? <div className="grid gap-3 border-t border-[var(--border)] pt-4">
          <div className="flex flex-col gap-2 sm:flex-row"><form action={(data) => review(relation,"confirm",data)}><Button type="submit" size="sm" loading={isPending}>确认这条关系</Button></form><form action={(data) => review(relation,"reject",data)}><Button type="submit" size="sm" variant="secondary" disabled={isPending}>拒绝这条关系</Button></form></div>
          <form action={(data) => review(relation,"correct",data)} className="grid gap-3 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold">纠正关系类型<select name="correctedRelationType" defaultValue={relation.relationType} className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3">{LIFE_RELATION_TYPES.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}</select></label><Input label="纠正后的关系陈述" name="correctedStatement" defaultValue={relation.statement} maxLength={500} required /><div className="sm:col-span-2"><Button type="submit" size="sm" variant="secondary" disabled={isPending}>纠正并保留旧关系</Button></div></form>
        </div> : null}
      </article>)}</div>}
  </section>;
}
