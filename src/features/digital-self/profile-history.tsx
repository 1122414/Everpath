"use client";

import { useMemo, useState } from "react";

import { compareProfileSnapshots, type ProfileComparisonEntry } from "./profile-comparison";
import {
  PROFILE_CATEGORY_LABELS,
  type ProfileSnapshot,
  type ProfileSnapshotItem,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

function isAtLeastOneYear(past: string, current: string) {
  return new Date(current).getTime() - new Date(past).getTime() >= 365 * DAY_MS;
}

function Sources({ item }: { item: ProfileSnapshotItem }) {
  if (!item.sources.length) {
    return <p className="text-xs text-[var(--text-secondary)]">当时没有可展示的来源</p>;
  }
  return (
    <div className="grid gap-1 text-xs text-[var(--text-secondary)]">
      {item.sources.map((source) => (
        <p key={`${source.type}-${source.id}`}>
          {source.available ? `来源：${source.label}` : "来源已删除或不可用"}
        </p>
      ))}
    </div>
  );
}

function ComparisonEntry({ entry }: { entry: ProfileComparisonEntry }) {
  return (
    <article className="grid gap-3 rounded-[var(--radius-control)] border border-[var(--border)] p-4">
      <p className="text-xs font-semibold text-[var(--brand-primary)]">
        {PROFILE_CATEGORY_LABELS[entry.category]} · {entry.normalizedTopic}
      </p>
      {entry.past ? (
        <div className="grid gap-1.5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">过去</p>
          <p className="leading-7">{entry.past.statement}</p>
          <Sources item={entry.past} />
        </div>
      ) : null}
      {entry.current ? (
        <div className="grid gap-1.5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">现在</p>
          <p className="leading-7">{entry.current.statement}</p>
          <Sources item={entry.current} />
        </div>
      ) : null}
    </article>
  );
}

export function ProfileHistory({
  snapshots,
  loadError = false,
}: {
  snapshots: ProfileSnapshot[];
  loadError?: boolean;
}) {
  const ordered = useMemo(
    () => [...snapshots].sort((a, b) => a.versionNumber - b.versionNumber),
    [snapshots],
  );
  const current = ordered.at(-1);
  const historical = current ? ordered.filter((snapshot) => snapshot.id !== current.id) : [];
  const [selectedId, setSelectedId] = useState(historical.at(-1)?.id ?? "");
  const selected = historical.find((snapshot) => snapshot.id === selectedId) ?? historical.at(-1);
  const comparison = selected && current
    ? compareProfileSnapshots(selected, current)
    : null;

  return (
    <section className="grid gap-5" aria-labelledby="profile-history-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">Digital Self · 真实时间点</p>
        <h2 id="profile-history-heading" className="mt-2 text-2xl font-semibold">档案历史</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
          每个版本都是当时已采纳档案的只读记录，今天的修正不会改写过去。
        </p>
      </div>

      {loadError ? (
        <p role="alert" className="rounded-[var(--radius-control)] border border-[var(--danger)] p-4 text-sm text-[var(--danger)]">
          档案历史暂时无法读取；当前档案仍可继续使用。
        </p>
      ) : !comparison || !selected || !current ? (
        <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-5">
          <p className="font-semibold">还需要另一个真实时间点才能比较</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">确认一次档案变化后，这里会保留新的不可变版本。</p>
        </div>
      ) : (
        <>
          <label className="grid max-w-md gap-2 text-sm font-semibold">
            选择历史版本
            <select
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
              className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3"
            >
              {historical.map((snapshot) => (
                <option key={snapshot.id} value={snapshot.id}>
                  版本 {snapshot.versionNumber} · {formatDate(snapshot.capturedAt)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-5 sm:grid-cols-2">
            <div>
              {isAtLeastOneYear(selected.capturedAt, current.capturedAt) ? (
                <p className="text-sm font-semibold text-[var(--brand-primary)]">一年前的我</p>
              ) : <p className="text-sm font-semibold text-[var(--text-secondary)]">过去版本</p>}
              <p className="mt-1">{formatDate(selected.capturedAt)}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-secondary)]">当前版本</p>
              <p className="mt-1">{formatDate(current.capturedAt)}</p>
            </div>
          </div>

          {([
            ["新增", comparison.added],
            ["发生变化", comparison.changed],
            ["已结束", comparison.ended],
            ["保持", comparison.retained],
          ] as const).map(([label, entries]) => (
            <div key={label} className="grid gap-3">
              <h3 className="text-lg font-semibold">{label}</h3>
              {entries.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {entries.map((entry) => (
                    <ComparisonEntry
                      key={`${label}-${entry.key}-${entry.past?.id ?? ""}-${entry.current?.id ?? ""}`}
                      entry={entry}
                    />
                  ))}
                </div>
              ) : <p className="text-sm text-[var(--text-secondary)]">这个时期没有此类变化。</p>}
            </div>
          ))}
        </>
      )}
    </section>
  );
}
