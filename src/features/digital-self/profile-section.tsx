"use client";

import { CircleHelp, FileCheck2, Sparkles, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { createProfileFact, reviewProfileInference } from "./actions";
import { requestProfileCandidates } from "./api-client";
import {
  PROFILE_CATEGORY_LABELS,
  PROFILE_CLASSIFICATION_LABELS,
  type ProfileItem,
  type ProfileItemSource,
} from "./types";

function sourceHref(source: ProfileItemSource) {
  if (source.type === "profile") return "/onboarding";
  if (source.type === "path") return `/paths/${source.id}`;
  if (source.type === "record" || source.type === "progression_event") return "/life";
  if (source.type === "route_version" || source.type === "path_stage") return "/paths";
  return null;
}

function ClassificationIcon({ classification }: { classification: ProfileItem["classification"] }) {
  if (classification === "user_fact") {
    return <UserRoundCheck aria-hidden="true" className="size-4" />;
  }
  if (classification === "evidence_inference") {
    return <FileCheck2 aria-hidden="true" className="size-4" />;
  }
  return <CircleHelp aria-hidden="true" className="size-4" />;
}

export function ProfileSection({
  items,
  loadError = false,
}: {
  items: ProfileItem[];
  loadError?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [generationFailed, setGenerationFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  function addFact(formData: FormData) {
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const result = await createProfileFact(formData);
      if (!result.ok) return setError(result.message);
      setStatus("用户事实已保存。");
      router.refresh();
    });
  }

  function review(
    item: ProfileItem,
    decision: "confirm" | "reject" | "correct",
    formData: FormData,
  ) {
    formData.set("itemId", item.id);
    formData.set("decision", decision);
    formData.set("expectedUpdatedAt", item.updatedAt);
    if (decision !== "correct") formData.set("correctedStatement", "");
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const result = await reviewProfileInference(formData);
      if (!result.ok) return setError(result.message);
      setStatus(
        decision === "confirm"
          ? "已确认这条推断。"
          : decision === "reject"
            ? "已记录拒绝；原始记录和审阅历史仍保留。"
            : "已按你的陈述保存为用户事实。",
      );
      router.refresh();
    });
  }

  function generateCandidates() {
    setError(null);
    setStatus(null);
    startTransition(async () => {
      try {
        const result = await requestProfileCandidates();
        setGenerationFailed(false);
        setStatus(
          result.createdIds.length
            ? `已生成 ${result.createdIds.length} 条待核对内容。`
            : "现有证据暂时没有形成新的待核对内容。",
        );
        router.refresh();
      } catch {
        setGenerationFailed(true);
        setError("待核对内容生成失败，请稍后重试。");
      }
    });
  }

  return (
    <section className="grid gap-6" aria-labelledby="digital-self-profile-heading">
      <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <p className="text-sm font-semibold text-[var(--brand-primary)]">Digital Self · 由你核对</p>
          <h2 id="digital-self-profile-heading" className="mt-2 text-2xl font-semibold">档案条目</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
            用户事实、历史证据推断和不确定推断会明确分开。AI 内容只有在你确认后才会采纳。
          </p>
        </div>
        <Button type="button" variant="secondary" loading={isPending} onClick={generateCandidates}>
          <Sparkles aria-hidden="true" className="size-4" />
          {generationFailed ? "重新生成待核对内容" : "生成待核对内容"}
        </Button>
      </div>

      {loadError ? (
        <p role="alert" className="rounded-[var(--radius-control)] border border-[var(--danger)] p-4 text-sm text-[var(--danger)]">
          数字自我档案暂时无法读取；Path 与人生记录仍可继续使用。
        </p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {status ? <p role="status" className="text-sm font-semibold text-[var(--brand-primary)]">{status}</p> : null}

      {!items.length && !loadError ? (
        <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-5">
          <p className="font-semibold">还没有档案条目</p>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            可以先添加一条你明确知道的事实，或在留下 Path 与人生记录后生成待核对内容。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[var(--brand-primary)]">
                  {PROFILE_CATEGORY_LABELS[item.category]}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-2.5 py-1">
                  <ClassificationIcon classification={item.classification} />
                  {PROFILE_CLASSIFICATION_LABELS[item.classification]}
                </span>
                {item.adoptionStatus !== "adopted" ? (
                  <span className="rounded-full bg-[var(--bg-surface-soft)] px-2.5 py-1 text-[var(--text-secondary)]">
                    {item.adoptionStatus === "pending"
                      ? "待核对"
                      : item.adoptionStatus === "rejected"
                        ? "已拒绝"
                        : item.adoptionStatus === "corrected"
                          ? "已纠正"
                          : "已归档"}
                  </span>
                ) : null}
              </div>
              <p className="text-base leading-7">{item.statement}</p>
              <div className="grid gap-1.5 text-sm text-[var(--text-secondary)]">
                {item.evidenceStatus === "missing" || !item.sources.length ? (
                  <span>来源：原来源已删除</span>
                ) : item.sources.map((source) => {
                  const href = sourceHref(source);
                  const label = `来源：${source.label}`;
                  return href ? (
                    <Link key={`${source.type}-${source.id}`} href={href} className="underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--brand-primary)]">
                      {label}
                    </Link>
                  ) : <span key={`${source.type}-${source.id}`}>{label}</span>;
                })}
              </div>
              {item.adoptionStatus === "pending" ? (
                <div className="grid gap-3 border-t border-[var(--border)] pt-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <form action={(formData) => review(item, "confirm", formData)}>
                      <Button type="submit" size="sm" loading={isPending}>确认这条推断</Button>
                    </form>
                    <form action={(formData) => review(item, "reject", formData)}>
                      <Button type="submit" size="sm" variant="secondary" disabled={isPending}>拒绝这条推断</Button>
                    </form>
                  </div>
                  <form action={(formData) => review(item, "correct", formData)} className="grid gap-2">
                    <Input
                      label="按你的理解纠正"
                      name="correctedStatement"
                      defaultValue={item.statement}
                      maxLength={500}
                      required
                    />
                    <div><Button type="submit" size="sm" variant="secondary" disabled={isPending}>纠正并保存为用户事实</Button></div>
                  </form>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <form action={addFact} className="grid gap-4 rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h3 className="font-semibold">添加一条你明确知道的事实</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">你的明确陈述拥有最高解释权。</p>
        </div>
        <label className="grid gap-2 text-sm font-semibold">
          类别
          <select name="category" defaultValue="preference" className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3" required>
            {Object.entries(PROFILE_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <Input label="生效日期" name="effectiveFrom" type="date" required />
        <div className="sm:col-span-2"><Input label="事实陈述" name="statement" maxLength={500} required /></div>
        <div className="sm:col-span-2"><Input label="主题" name="normalizedTopic" description="用于保留同一主题下的变化与冲突。" maxLength={160} required /></div>
        <div className="sm:col-span-2"><Button type="submit" loading={isPending}>添加用户事实</Button></div>
      </form>
    </section>
  );
}
