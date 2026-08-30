"use client";

import Link from "next/link";
import { useState } from "react";

import { PathCard } from "./path-card";
import { PATH_STATUS_LABELS, PATH_STATUSES, type Path } from "./types";

const filterLabels = {
  active: "正在进行",
  paused: "暂停",
  completed: "已完成",
} as const;

export function PathList({ paths }: { paths: Path[] }) {
  const [selectedStatus, setSelectedStatus] = useState<Path["status"]>("active");

  if (paths.length === 0) {
    return (
      <section className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-soft)] px-6 py-12 text-center">
        <h2 className="text-2xl font-semibold">还没有 Path</h2>
        <p className="mx-auto mt-3 max-w-lg leading-7 text-[var(--text-secondary)]">
          从一个真实目标开始，把它拆成属于你的阶段，而不是套用统一进度。
        </p>
        <Link
          href="/paths/new"
          className="mt-6 inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-5 text-sm font-semibold text-white"
        >
          建立第一条路径
        </Link>
      </section>
    );
  }

  const selectedPaths = paths.filter((path) => path.status === selectedStatus);

  return (
    <div className="grid min-h-0 gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-3">
        <div className="grid grid-cols-3 gap-1 lg:grid-cols-1" aria-label="Path 状态筛选">
          {PATH_STATUSES.map((status) => {
            const count = paths.filter((path) => path.status === status).length;
            const selected = status === selectedStatus;
            return (
              <button
                key={status}
                type="button"
                aria-label={`${filterLabels[status]} ${count}`}
                aria-pressed={selected}
                onClick={() => setSelectedStatus(status)}
                className={`flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${selected ? "bg-[var(--brand-soft)] text-[var(--brand-primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-soft)] hover:text-[var(--text-primary)]"}`}
              >
                <span>{filterLabels[status]}</span>
                <span>{count}</span>
              </button>
            );
          })}
        </div>
        <Link href="/paths/new" className="mt-3 hidden min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white lg:flex">
          新建 Path
        </Link>
      </aside>

      <section className="min-w-0 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6" aria-labelledby="selected-paths-heading">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[var(--brand-primary)]">{PATH_STATUS_LABELS[selectedStatus]}</p>
            <h2 id="selected-paths-heading" className="mt-1 text-xl font-semibold">{filterLabels[selectedStatus]}的 Path</h2>
          </div>
          <Link href="/paths/new" className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white lg:hidden">
            新建
          </Link>
        </div>
        {selectedPaths.length ? (
          <div className="mt-5 grid gap-3 lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto lg:pr-2">
            {selectedPaths.map((path) => <PathCard key={path.id} path={path} />)}
          </div>
        ) : (
          <div className="mt-5 rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-8 text-center">
            <p className="font-semibold">这里暂时没有 Path</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">切换状态，或建立一条新路径。</p>
          </div>
        )}
      </section>
    </div>
  );
}
