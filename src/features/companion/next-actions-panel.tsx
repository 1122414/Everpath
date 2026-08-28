"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TraceForm } from "@/features/paths/trace-form";

import { requestNextActions } from "./api-client";
import type { NextActionsResult } from "./schemas";

export function NextActionsPanel({ pathId }: { pathId: string }) {
  const [availableMinutes, setAvailableMinutes] = useState("45");
  const [result, setResult] = useState<NextActionsResult | null>(null);
  const [selectedAction, setSelectedAction] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSelectedAction(null);
    setIsLoading(true);
    try {
      const nextResult = await requestNextActions({
        pathId,
        availableMinutes: Number(availableMinutes),
      });
      setResult(nextResult);
    } catch {
      setResult(null);
      setError("下一步建议生成失败，请稍后重试。");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="grid gap-5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] p-4 sm:p-5" aria-labelledby="next-actions-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">可选建议 · 由你决定是否采用</p>
        <h3 id="next-actions-heading" className="mt-1 text-xl font-semibold">按这次可用时间想下一步</h3>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          建议只用于降低开始门槛，不会自动标记完成或进境。
        </p>
      </div>
      <form onSubmit={generate} className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            label="这次可以投入多少分钟"
            type="number"
            min={5}
            max={240}
            value={availableMinutes}
            onChange={(event) => setAvailableMinutes(event.target.value)}
            required
          />
        </div>
        <Button type="submit" loading={isLoading}>
          {error ? "重新生成下一步行动" : "生成下一步行动"}
        </Button>
      </form>
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {result ? (
        <div className="grid gap-4">
          <p className="text-sm leading-6 text-[var(--text-secondary)]">{result.contextNote}</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.actions.map((action, index) => (
              <article key={`${action.title}-${index}`} className="rounded-[var(--radius-control)] border border-[var(--border)] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-primary)]">做什么</p>
                <h4 className="mt-1 font-semibold">{action.title}</h4>
                <p className="mt-4 text-xs font-semibold text-[var(--text-secondary)]">为什么</p>
                <p className="mt-1 text-sm leading-6">{action.why}</p>
                <p className="mt-4 text-sm font-semibold">建议时间：{action.minutes} 分钟</p>
                <p className="mt-4 text-xs font-semibold text-[var(--text-secondary)]">适合记录</p>
                <p className="mt-1 text-sm leading-6">{action.evidencePrompt}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="mt-4"
                  onClick={() => setSelectedAction(index)}
                >
                  记录这次行动
                </Button>
              </article>
            ))}
          </div>
          {selectedAction !== null ? (
            <div className="grid gap-3 rounded-[var(--radius-control)] border border-[var(--brand-primary)] p-4">
              <div>
                <p className="font-semibold">把实际发生的内容记为足迹</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">预填内容可以修改；请只保存真实发生的行动。</p>
              </div>
              <TraceForm
                key={selectedAction}
                pathId={pathId}
                initialContent={`计划行动：${result.actions[selectedAction].title}\n实际发生：\n适合记录：${result.actions[selectedAction].evidencePrompt}`}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
