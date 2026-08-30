"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { adoptLibraryPathAction } from "./library-actions";
import { createAdaptationDraft, type PublishedLibraryVersion } from "./personalization";
import type { LibraryVersion, MarketplaceListing } from "./types";

const SOURCE = {
  official: "官方",
  professional: "专业创作者",
  community: "社区",
} as const;

export function LibraryPanel({
  versions,
  listings,
}: {
  versions: LibraryVersion[];
  listings: MarketplaceListing[];
}) {
  const [selectedId, setSelectedId] = useState(versions[0]?.id ?? "");
  const [focuses, setFocuses] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, ReturnType<typeof createAdaptationDraft>>>({});
  const [status, setStatus] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const selected = versions.find((version) => version.id === selectedId) ?? versions[0];
  const listing = selected ? listings.find((item) => item.libraryVersionId === selected.id) : undefined;
  const paid = listing?.pricing === "paid_unavailable";
  const draft = selected ? drafts[selected.id] : undefined;

  async function adopt(version: LibraryVersion) {
    const form = new FormData();
    form.set("versionId", version.id);
    form.set("focus", focuses[version.id] ?? "");
    setLoading(version.id);
    const result = await adoptLibraryPathAction(form);
    setLoading(null);
    setStatus((items) => ({
      ...items,
      [version.id]: result.ok ? "已加入你的 Paths；上游更新不会覆盖这个副本。" : result.message,
    }));
  }

  return (
    <section className="grid gap-4" aria-labelledby="library-heading">
      <div>
        <p className="text-xs font-semibold text-[var(--brand-primary)]">PATH LIBRARY · 来源可见</p>
        <h2 id="library-heading" className="mt-1 text-xl font-semibold">推荐路径</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">浏览不读取私人 Profile；确认后才创建独立副本。</p>
      </div>

      {!versions.length ? (
        <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-8 text-center">
          <p className="font-semibold">暂无可用 Path 版本</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">发布完成后会在这里显示。</p>
        </div>
      ) : (
        <div className="grid min-h-0 gap-4 xl:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="grid content-start gap-2 xl:max-h-[calc(100dvh-20rem)] xl:overflow-y-auto xl:pr-1" aria-label="Path 版本列表">
            {versions.map((version) => {
              const active = version.id === selected?.id;
              return (
                <button
                  key={version.id}
                  type="button"
                  aria-label={`查看${version.title}`}
                  aria-pressed={active}
                  onClick={() => setSelectedId(version.id)}
                  className={`min-h-24 rounded-[var(--radius-control)] border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${active ? "border-[var(--brand-primary)] bg-[var(--brand-soft)]" : "border-[var(--border)] bg-white hover:border-[var(--brand-primary)]"}`}
                >
                  <span className="block text-xs font-semibold text-[var(--brand-primary)]">{SOURCE[version.sourceType]} · {version.creatorName} · v{version.version}</span>
                  <span className="mt-1 block font-semibold">{version.title}</span>
                  <span className="mt-1 block truncate text-xs text-[var(--text-secondary)]">{version.goal}</span>
                </button>
              );
            })}
          </div>

          {selected ? (
            <article className="grid content-start gap-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--brand-primary)]">Path 详情 · v{selected.version}</p>
                  <h3 className="mt-1 text-xl font-semibold">{selected.title}</h3>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">{selected.goal}</p>
                </div>
                {listing ? <span className="rounded-full bg-[var(--bg-surface-soft)] px-3 py-1.5 text-xs font-semibold">{listing.priceLabel}{listing.ratingCount ? ` · ${listing.averageRating} / 5` : ""}</span> : null}
              </div>

              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p>适用：{selected.applicableConditions.join("、")}</p>
                <p>不适用：{selected.unsuitableConditions.join("、")}</p>
                <p className="text-[var(--text-secondary)] sm:col-span-2">面向 {selected.targetAudience} · {selected.updateCommitment}</p>
              </div>

              <ol className="grid gap-2 sm:grid-cols-3" aria-label={`${selected.title}阶段`}>
                {selected.stages.map((stage) => (
                  <li key={stage.order} className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-3 text-sm">
                    <span className="text-xs font-semibold text-[var(--brand-primary)]">阶段 {stage.order}</span>
                    <span className="mt-1 block font-semibold">{stage.title}</span>
                  </li>
                ))}
              </ol>

              <label className="grid gap-2 text-sm font-semibold">
                {selected.title}的个性化重点
                <input
                  value={focuses[selected.id] ?? ""}
                  onChange={(event) => setFocuses((items) => ({ ...items, [selected.id]: event.target.value }))}
                  maxLength={200}
                  className="min-h-11 rounded-[var(--radius-control)] border px-3"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setDrafts((items) => ({
                    ...items,
                    [selected.id]: createAdaptationDraft(selected as PublishedLibraryVersion, focuses[selected.id] ?? ""),
                  }))}
                  aria-label={`预览${selected.title}适配`}
                >
                  预览适配
                </Button>
                <Button
                  disabled={paid || !draft}
                  loading={loading === selected.id}
                  onClick={() => adopt(selected)}
                  aria-label={draft ? `确认采用${selected.title}` : `采用${selected.title}`}
                >
                  {paid ? "暂未开放购买" : draft ? "确认采用" : "先预览"}
                </Button>
              </div>

              {draft ? (
                <div className="rounded-[var(--radius-control)] bg-[var(--brand-soft)] p-3">
                  <p className="font-semibold">尚未加入 Paths</p>
                  <p className="mt-1 text-sm">重点：{draft.focus || "保持原始版本"}</p>
                  <p className="mt-1 text-sm">首阶段练习：{draft.stages[0].practiceActions.join("、")}</p>
                </div>
              ) : null}
              {status[selected.id] ? <p role="status" className="text-sm">{status[selected.id]}</p> : null}
            </article>
          ) : null}
        </div>
      )}
    </section>
  );
}
