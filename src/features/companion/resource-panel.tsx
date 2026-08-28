"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { requestResources } from "./api-client";
import type { SafeResourceRecommendation } from "./schemas";

export function ResourcePanel({ pathId }: { pathId: string }) {
  const [resources, setResources] = useState<SafeResourceRecommendation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function loadResources() {
    setError(null);
    setIsLoading(true);
    try {
      setResources(await requestResources({ pathId }));
    } catch {
      setResources(null);
      setError("资源推荐暂时不可用，请稍后重试。");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="grid gap-5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] p-4 sm:p-5" aria-labelledby="resource-panel-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">白名单资源 · 外部内容</p>
        <h3 id="resource-panel-heading" className="mt-1 text-xl font-semibold">当前阶段学习资源</h3>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          资源是可选参考；打开后会离开 Everpath，请自行判断内容是否适合当前实践。
        </p>
      </div>
      <div>
        <Button type="button" variant="secondary" loading={isLoading} onClick={loadResources}>
          {error ? "重新推荐当前阶段资源" : "推荐当前阶段资源"}
        </Button>
      </div>
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {resources?.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">当前阶段暂时没有匹配的白名单资源。</p>
      ) : null}
      {resources?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {resources.map((resource) => (
            <article key={resource.url} className="flex flex-col rounded-[var(--radius-control)] border border-[var(--border)] p-4">
              <p className="text-xs font-semibold text-[var(--brand-primary)]">{resource.provider}</p>
              <h4 className="mt-2 font-semibold">{resource.title}</h4>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{resource.reason}</p>
              <p className="mt-3 text-sm leading-6"><strong>建议用法：</strong>{resource.suggestedUse}</p>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center font-semibold text-[var(--brand-primary)] underline-offset-4 hover:underline"
                aria-label={`打开外部资源：${resource.title}`}
              >
                打开外部资源 ↗
              </a>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
