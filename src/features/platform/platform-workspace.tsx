"use client";

import { useState } from "react";

import { CompanionPanel } from "./companion-panel";
import { CreatorStudio } from "./creator-studio";
import { ExtensionPanel } from "./extension-panel";
import { LibraryPanel } from "./library-panel";
import { MarketplacePanel } from "./marketplace-panel";
import type {
  CompanionPlatformData,
  ExtensionPlatformData,
  LibraryPlatformData,
  PlatformAudit,
  PlatformPath,
} from "./types";

const tabs = [
  { id: "library", label: "Path Library" },
  { id: "marketplace", label: "Marketplace" },
  { id: "creator", label: "我的发布" },
  { id: "extension", label: "Extension" },
  { id: "companion", label: "Companion" },
  { id: "controls", label: "权限与审计" },
] as const;

type PlatformTab = (typeof tabs)[number]["id"];

const SUBJECT_LABEL = {
  library: "Library",
  path: "Path",
  extension: "Extension",
  proposal: "候选",
  companion: "Companion",
  rating: "评分",
} as const;

function AuditPanel({ audits }: { audits: PlatformAudit[] }) {
  return (
    <section aria-labelledby="controls-heading">
      <p className="text-xs font-semibold text-[var(--brand-primary)]">PERMISSION CONTROL</p>
      <h2 id="controls-heading" className="mt-1 text-xl font-semibold">授权与审计</h2>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">记录操作和范围，不复制私人正文。</p>
      {audits.length ? (
        <ul className="mt-4 grid gap-2">
          {audits.map((audit) => (
            <li key={audit.id} className="rounded-[var(--radius-control)] border bg-white p-3 text-sm">
              <span className="font-semibold">{SUBJECT_LABEL[audit.subjectKind]} · {audit.action}</span>
              <span className="ml-2 text-[var(--text-secondary)]">{new Date(audit.createdAt).toLocaleString("zh-CN")}</span>
              {Object.keys(audit.metadata).length ? (
                <details className="mt-2 text-xs text-[var(--text-secondary)]">
                  <summary className="cursor-pointer font-semibold">查看元数据</summary>
                  <code className="mt-2 block overflow-x-auto">{JSON.stringify(audit.metadata)}</code>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 rounded-[var(--radius-control)] border bg-white p-4 text-sm">暂无平台操作记录。</p>}
    </section>
  );
}

export function PlatformWorkspace({
  library,
  extension,
  companion,
  paths,
  issues,
}: {
  library: LibraryPlatformData;
  extension: ExtensionPlatformData;
  companion: CompanionPlatformData;
  paths: PlatformPath[];
  issues: string[];
}) {
  const [activeTab, setActiveTab] = useState<PlatformTab>("library");

  const panel = activeTab === "library"
    ? <LibraryPanel versions={library.versions} listings={library.listings} />
    : activeTab === "marketplace"
      ? <MarketplacePanel versions={library.versions} listings={library.listings} adoptedVersionIds={library.adoptedVersionIds} />
      : activeTab === "creator"
        ? <CreatorStudio ownVersions={library.ownVersions} />
        : activeTab === "extension"
          ? <ExtensionPanel definitions={extension.definitions} grants={extension.grants} proposals={extension.proposals} paths={paths} />
          : activeTab === "companion"
            ? <CompanionPanel definitions={companion.definitions} grants={companion.grants} suggestions={companion.suggestions} paths={paths} />
            : <AuditPanel audits={companion.audits} />;

  return (
    <div className="grid gap-4">
      {issues.length ? (
        <aside role="alert" className="rounded-[var(--radius-control)] border border-[var(--warning)] bg-white px-4 py-3 text-sm">
          <span className="font-semibold">部分模块暂不可用：</span> {issues.join("、")}。
        </aside>
      ) : null}
      <div className="grid min-h-0 gap-4 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        <nav aria-label="平台分区" className="flex gap-1 overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-2 lg:grid lg:overflow-visible">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-11 shrink-0 rounded-[var(--radius-control)] px-3 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${selected ? "bg-[var(--brand-soft)] text-[var(--brand-primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-soft)] hover:text-[var(--text-primary)]"}`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
        <div className="min-w-0 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto">
          {panel}
        </div>
      </div>
    </div>
  );
}
