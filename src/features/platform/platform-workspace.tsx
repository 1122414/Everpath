"use client";

import { useEffect, useState } from "react";
import { CompanionPanel } from "./companion-panel";
import { CreatorStudio } from "./creator-studio";
import { ExtensionPanel } from "./extension-panel";
import { LibraryPanel } from "./library-panel";
import { MarketplacePanel } from "./marketplace-panel";
import type { CompanionPlatformData,ExtensionPlatformData,LibraryPlatformData,PlatformPath } from "./types";

const SUBJECT_LABEL={library:"Library",path:"Path",extension:"Extension",proposal:"候选",companion:"Companion",rating:"评分"} as const;
const TABS = [{ id: "library", label: "Library" }, { id: "marketplace", label: "Marketplace" }, { id: "creator", label: "Creator" }, { id: "extension", label: "Extension" }, { id: "companion", label: "Companion" }, { id: "controls", label: "权限与审计" }];

export function PlatformWorkspace({library,extension,companion,paths,issues}:{library:LibraryPlatformData;extension:ExtensionPlatformData;companion:CompanionPlatformData;paths:PlatformPath[];issues:string[]}) {
  const [active, setActive] = useState("library");
  useEffect(() => {
    const syncHash = () => {
      const id = window.location.hash.slice(1);
      if (TABS.some((tab) => tab.id === id)) setActive(id);
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);
  function selectTab(id: string) {
    setActive(id);
    window.history.replaceState(window.history.state, "", "#" + id);
  }
  return <div className="paper-workspace grid gap-8"><div role="tablist" aria-label="平台分区" className="paper-tabs flex-wrap">{TABS.map((tab, index) => <button key={tab.id} id={"tab-" + tab.id} role="tab" type="button" aria-selected={active === tab.id} aria-controls={tab.id} tabIndex={active === tab.id ? 0 : -1} onClick={() => selectTab(tab.id)} onKeyDown={(event) => {
    const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!offset && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const target = TABS[event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1 : (index + offset + TABS.length) % TABS.length];
    selectTab(target.id);
    document.getElementById("tab-" + target.id)?.focus();
  }}>{tab.label}</button>)}</div>{issues.length?<aside role="alert" className="rounded-[var(--radius-card)] border border-[var(--warning)] bg-white p-4"><p className="font-semibold">部分平台模块暂时不可用</p><p className="mt-1 text-sm text-[var(--text-secondary)]">{issues.join("、")}。核心 Paths 与人生档案仍可正常使用。</p></aside>:null}<div id="library" role="tabpanel" aria-labelledby="tab-library" hidden={active !== "library"} className="scroll-mt-28"><LibraryPanel versions={library.versions} listings={library.listings}/></div><div id="marketplace" role="tabpanel" aria-labelledby="tab-marketplace" hidden={active !== "marketplace"} className="scroll-mt-28"><MarketplacePanel versions={library.versions} listings={library.listings} adoptedVersionIds={library.adoptedVersionIds}/></div><div id="creator" role="tabpanel" aria-labelledby="tab-creator" hidden={active !== "creator"} className="scroll-mt-28"><CreatorStudio ownVersions={library.ownVersions}/></div><div id="extension" role="tabpanel" aria-labelledby="tab-extension" hidden={active !== "extension"} className="scroll-mt-28"><ExtensionPanel definitions={extension.definitions} grants={extension.grants} proposals={extension.proposals} paths={paths}/></div><div id="companion" role="tabpanel" aria-labelledby="tab-companion" hidden={active !== "companion"} className="scroll-mt-28"><CompanionPanel definitions={companion.definitions} grants={companion.grants} suggestions={companion.suggestions} paths={paths}/></div><section id="controls" role="tabpanel" aria-labelledby="tab-controls" hidden={active !== "controls"} className="scroll-mt-28"><p className="text-sm font-semibold text-[var(--brand-primary)]">Permission Control Center</p><h2 id="controls-heading" className="mt-1 text-2xl font-semibold">授权与审计</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">只记录操作、对象、范围数量和时间；不复制档案正文或外部活动摘要。</p>{companion.audits.length?<ul className="mt-5 grid gap-3">{companion.audits.map((audit)=><li key={audit.id} className="rounded-[var(--radius-control)] border bg-white p-4 text-sm"><span className="font-semibold">{SUBJECT_LABEL[audit.subjectKind]} · {audit.action}</span><span className="ml-2 text-[var(--text-secondary)]">{new Date(audit.createdAt).toLocaleString("zh-CN")}</span>{Object.keys(audit.metadata).length?<code className="mt-2 block overflow-x-auto text-xs text-[var(--text-secondary)]">{JSON.stringify(audit.metadata)}</code>:null}</li>)}</ul>:<p className="mt-5 rounded-[var(--radius-control)] border bg-white p-4 text-sm">暂无平台操作记录。</p>}</section></div>}
