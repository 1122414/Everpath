"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

import { forkWorldlineBranchAction } from "./full-actions";
import type { FullWorldlineView, WorldlineWorkspaceData } from "./full-queries";
import type { WorldlineSession } from "./types";
import { WorldSelector } from "./world-selector";
import { WorldlineBranches } from "./worldline-branches";
import { WorldlineComparisonPanel } from "./worldline-comparison";
import { WorldlineStart } from "./worldline-start";
import { WorldlineStateCard } from "./worldline-state-card";

function viewFor(
  worldline: FullWorldlineView,
  branch: FullWorldlineView["branches"][number],
  snapshots: WorldlineWorkspaceData["snapshots"],
) {
  const snapshot = snapshots.find((item) => item.id === worldline.snapshotId);
  if (!snapshot) return null;
  return {
    id: `${worldline.id}:${branch.id}`,
    title: `${worldline.title} · ${branch.label}`,
    snapshot: {
      id: snapshot.id,
      versionNumber: snapshot.versionNumber,
      capturedAt: snapshot.capturedAt,
    },
    rules: worldline.rules,
    mappings: {
      strengths: worldline.mappings
        .filter((item) => item.status === "confirmed" && item.kind === "strength")
        .map((item) => item.worldAttribute),
      limitations: worldline.mappings
        .filter((item) => item.status === "confirmed" && item.kind === "limitation")
        .map((item) => item.worldAttribute),
    },
    state: branch.currentState,
  };
}

export function WorldlineWorkspace({
  data,
  liteSession,
}: {
  data: WorldlineWorkspaceData;
  liteSession: WorldlineSession | null;
}) {
  const [workspace, setWorkspace] = useState(data);
  const [starting, setStarting] = useState(data.worldlines.length === 0);
  const [startMode, setStartMode] = useState<"full" | "lite">("full");
  const [worldlineId, setWorldlineId] = useState(data.worldlines[0]?.id ?? "");
  const worldline = workspace.worldlines.find((item) => item.id === worldlineId) ?? workspace.worldlines[0];
  const [branchId, setBranchId] = useState(worldline?.branches[0]?.id ?? "");
  const branch = worldline?.branches.find((item) => item.id === branchId) ?? worldline?.branches[0];
  const [turnStatus, setTurnStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [branchLabel, setBranchLabel] = useState("");
  const [compareKey, setCompareKey] = useState("");
  const comparisons = useMemo(
    () => workspace.worldlines.flatMap((item) => item.branches
      .map((candidate) => viewFor(item, candidate, workspace.snapshots))
      .filter((value): value is NonNullable<typeof value> => Boolean(value))),
    [workspace],
  );
  const left = worldline && branch ? viewFor(worldline, branch, workspace.snapshots) : null;
  const right = comparisons.find((item) => item.id === compareKey) ?? null;
  const latest = branch?.events.at(-1);

  function selectWorldline(id: string) {
    setWorldlineId(id);
    const next = workspace.worldlines.find((item) => item.id === id);
    setBranchId(next?.branches[0]?.id ?? "");
    setCompareKey("");
    setTurnStatus(null);
    setError(null);
  }

  async function advance(optionId: string) {
    if (!branch || !worldline) return;
    setLoading(true);
    setError(null);
    setTurnStatus(null);
    try {
      const response = await fetch("/api/worldline/turn", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          branchId: branch.id,
          optionId,
          expectedSequence: branch.currentSequence,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message ?? "状态没有保存，请重试。");
      setWorkspace((current) => ({
        ...current,
        worldlines: current.worldlines.map((item) => {
          if (item.id !== worldline.id) return item;
          return {
            ...item,
            branches: item.branches.map((candidate) => {
              if (candidate.id !== branch.id) return candidate;
              return {
                ...candidate,
                currentSequence: candidate.currentSequence + 1,
                currentState: body.state,
                events: [...candidate.events, {
                  id: body.eventId,
                  sequence: candidate.currentSequence + 1,
                  optionId,
                  narrative: body.narrative,
                  eventSummary: body.eventSummary,
                  resultState: body.state,
                  nextOptions: body.nextOptions,
                  ruleRationale: body.ruleRationale,
                  createdAt: new Date().toISOString(),
                }],
              };
            }),
          };
        }),
      }));
      setTurnStatus(body.narrative);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "状态没有保存，请重试。");
    } finally {
      setLoading(false);
    }
  }

  async function fork() {
    if (!latest || !branchLabel.trim()) return;
    const form = new FormData();
    form.set("eventId", latest.id);
    form.set("label", branchLabel);
    const result = await forkWorldlineBranchAction(form);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setTurnStatus("分支已建立。刷新页面后可独立推进。");
    setBranchLabel("");
  }

  if (starting) {
    return (
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="世界线模式" className="inline-flex rounded-[var(--radius-control)] border bg-white p-1">
            {(["full", "lite"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={startMode === mode}
                onClick={() => setStartMode(mode)}
                className="min-h-9 rounded-[calc(var(--radius-control)-0.25rem)] px-4 text-sm font-semibold text-[var(--text-secondary)] aria-selected:bg-[var(--brand-primary)] aria-selected:text-white"
              >
                {mode === "full" ? "完整世界线" : "短推演"}
              </button>
            ))}
          </div>
          {workspace.worldlines.length ? (
            <Button variant="ghost" onClick={() => setStarting(false)}>返回现有世界线</Button>
          ) : null}
        </div>
        {startMode === "full" ? (
          <WorldlineStart templates={workspace.templates} customRules={workspace.customRules} snapshots={workspace.snapshots} />
        ) : (
          <WorldSelector initialSession={liteSession} />
        )}
      </div>
    );
  }

  if (!worldline || !branch) {
    return <WorldlineStart templates={workspace.templates} customRules={workspace.customRules} snapshots={workspace.snapshots} />;
  }

  const snapshot = workspace.snapshots.find((item) => item.id === worldline.snapshotId);
  const confirmedMappings = worldline.mappings.filter((item) => item.status === "confirmed");
  const strengthCount = confirmedMappings.filter((item) => item.kind === "strength").length;
  const limitationCount = confirmedMappings.filter((item) => item.kind === "limitation").length;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="grid min-w-64 gap-1 text-sm font-semibold">
          当前 Worldline
          <select value={worldline.id} onChange={(event) => selectWorldline(event.target.value)} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3">
            {workspace.worldlines.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <Button variant="secondary" onClick={() => setStarting(true)}>开启新世界线</Button>
      </div>

      <div className="grid min-h-0 gap-5 lg:grid-cols-12 lg:items-start">
        <main className="grid content-start gap-4 lg:col-span-7 lg:h-[calc(100dvh-17rem)] lg:overflow-y-auto lg:pr-2">
          <section className="rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--violet-100)] p-5">
            <p className="text-xs font-semibold text-[var(--violet-600)]">虚构叙事 · 不写回现实</p>
            <h2 className="mt-1 text-xl font-semibold">这轮发生了什么</h2>
            <p className="mt-2 leading-7">{latest?.narrative ?? "世界线已经开启，等待第一个选择。"}</p>
            {latest?.ruleRationale ? <p className="mt-2 text-xs text-[var(--text-secondary)]">规则依据：{latest.ruleRationale}</p> : null}
          </section>

          <section className="grid gap-2" aria-labelledby="choices-heading">
            <h3 id="choices-heading" className="text-lg font-semibold">下一步选择</h3>
            {(latest?.nextOptions ?? []).map((option) => (
              <button key={option.id} type="button" disabled={loading} onClick={() => advance(option.id)} className="rounded-[var(--radius-control)] border bg-white px-4 py-3 text-left hover:border-[var(--violet-600)] disabled:opacity-60">
                <span className="font-semibold">{option.label}</span>
                <span className="ml-2 text-sm text-[var(--text-secondary)]">{option.description}</span>
              </button>
            ))}
          </section>

          {turnStatus ? <p role="status" className="rounded-[var(--radius-control)] bg-[var(--brand-soft)] p-3 text-sm">{turnStatus}</p> : null}
          {error ? <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] p-3 text-sm text-[var(--danger)]">{error}</p> : null}
          {left && right ? <WorldlineComparisonPanel left={left} right={right} /> : null}
        </main>

        <aside className="grid content-start gap-4 lg:col-span-5 lg:h-[calc(100dvh-17rem)] lg:overflow-y-auto lg:pr-2">
          <section className="rounded-[var(--radius-card)] border bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--brand-primary)]">真实档案 · 只读</p>
                <p className="mt-1 font-semibold">Profile v{snapshot?.versionNumber}</p>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">启动后固定</p>
            </div>
            <p className="mt-3 text-sm text-[var(--text-secondary)]">{strengthCount} 项优势 · {limitationCount} 项限制</p>
            <ul className="mt-2 grid gap-1 text-xs text-[var(--text-secondary)]">
              {confirmedMappings.slice(0, 2).map((item) => <li key={`${item.sourceProfileItemId}-${item.kind}`}>{item.kind === "strength" ? "优势来源" : "限制来源"}：{item.sourceStatement}</li>)}
            </ul>
          </section>

          <WorldlineStateCard state={branch.currentState} />
          <WorldlineBranches branches={worldline.branches} selectedId={branch.id} onSelect={setBranchId} />

          <section className="grid gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white p-4">
            <label className="grid gap-2 text-sm font-semibold">
              新分支名称
              <input value={branchLabel} onChange={(event) => setBranchLabel(event.target.value)} className="min-h-11 rounded-[var(--radius-control)] border px-3" />
            </label>
            <Button variant="secondary" onClick={fork} disabled={!branchLabel.trim() || !latest}>从当前节点建立分支</Button>
          </section>

          <label className="grid gap-2 text-sm font-semibold">
            对比对象
            <select value={compareKey} onChange={(event) => setCompareKey(event.target.value)} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3">
              <option value="">暂不对比</option>
              {comparisons.filter((item) => item.id !== left?.id).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
        </aside>
      </div>

    </div>
  );
}
