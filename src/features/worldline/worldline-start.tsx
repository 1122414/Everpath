"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ProfileSnapshot } from "@/features/digital-self/types";

import { createWorldlineAction } from "./full-actions";
import type { CustomWorldRules, WorldlineTemplate } from "./full-queries";
import { proposeWorldMappings, type WorldMapping } from "./mapping";
import { MappingReview } from "./mapping-review";
import { RuleEditor } from "./rule-editor";
import type { WorldRules } from "./rules";

function date(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

const RULE_LABELS: Record<keyof WorldRules, string> = {
  society: "社会",
  technology: "技术",
  supernatural: "超自然",
  resources: "资源",
  mortality: "后果",
  education: "教育",
  prohibition: "禁则",
};

export function WorldlineStart({
  templates,
  customRules,
  snapshots,
}: {
  templates: WorldlineTemplate[];
  customRules: CustomWorldRules[];
  snapshots: ProfileSnapshot[];
}) {
  const [availableCustom, setAvailableCustom] = useState(customRules);
  const choices = useMemo(() => [
    ...templates.map((item) => ({ ...item, kind: "template" as const })),
    ...availableCustom.map((item) => ({
      ...item,
      key: item.id,
      source: "用户自定义",
      kind: "custom" as const,
    })),
  ], [templates, availableCustom]);
  const [snapshotId, setSnapshotId] = useState(snapshots.at(-1)?.id ?? "");
  const [ruleValue, setRuleValue] = useState(choices[0] ? `${choices[0].kind}:${choices[0].id}` : "");
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState(false);
  const [mappings, setMappings] = useState<WorldMapping[]>(() => (
    snapshots.at(-1) && templates[0]
      ? proposeWorldMappings(snapshots.at(-1)!, templates[0].rules)
      : []
  ));
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const snapshot = snapshots.find((item) => item.id === snapshotId);
  const selected = useMemo(
    () => choices.find((item) => `${item.kind}:${item.id}` === ruleValue),
    [choices, ruleValue],
  );

  function chooseSnapshot(id: string) {
    setSnapshotId(id);
    const nextSnapshot = snapshots.find((item) => item.id === id);
    if (nextSnapshot && selected) setMappings(proposeWorldMappings(nextSnapshot, selected.rules));
  }

  function chooseRules(value: string) {
    setRuleValue(value);
    const next = choices.find((item) => `${item.kind}:${item.id}` === value);
    if (snapshot && next) setMappings(proposeWorldMappings(snapshot, next.rules));
  }

  const ready = Boolean(
    title.trim()
    && mappings.length >= 2
    && mappings.every((item) => item.status !== "proposed")
    && mappings.some((item) => item.status === "confirmed" && item.kind === "strength")
    && mappings.some((item) => item.status === "confirmed" && item.kind === "limitation"),
  );

  async function launch() {
    if (!snapshot || !selected || !ready) return;
    setLoading(true);
    setError(null);
    setStatus(null);
    const data = new FormData();
    data.set("snapshotId", snapshot.id);
    data.set("ruleKind", selected.kind);
    data.set("ruleId", selected.id);
    data.set("title", title);
    data.set("mappings", JSON.stringify(mappings.map(({
      sourceProfileItemId,
      kind,
      worldAttribute,
      rationale,
      status: mappingStatus,
    }) => ({ sourceProfileItemId, kind, worldAttribute, rationale, status: mappingStatus }))));
    const result = await createWorldlineAction(data);
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setStatus("世界线已开启。刷新页面即可继续多轮推演。");
  }

  if (!snapshots.length) {
    return (
      <div className="rounded-[var(--radius-control)] border border-dashed p-5">
        <p className="font-semibold">需要至少一个真实 Profile 版本</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">先在“此刻”确认两项档案内容。</p>
      </div>
    );
  }

  return (
    <section className="grid gap-4" aria-labelledby="worldline-start-heading">
      <div>
        <p className="text-xs font-semibold text-[var(--violet-600)]">新世界线</p>
        <h2 id="worldline-start-heading" className="mt-1 text-xl font-semibold">选择世界，审核现实映射</h2>
      </div>
      <div className="grid min-h-0 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="grid content-start gap-4 rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--violet-100)] p-5 lg:col-span-5 lg:max-h-[calc(100dvh-13rem)] lg:overflow-y-auto">
          <label className="grid gap-2 text-sm font-semibold">
            选择 Real Self 版本
            <select value={snapshotId} onChange={(event) => chooseSnapshot(event.target.value)} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3">
              {snapshots.map((item) => (
                <option key={item.id} value={item.id}>Profile v{item.versionNumber} · {date(item.capturedAt)}</option>
              ))}
            </select>
          </label>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">选择世界</legend>
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
              {choices.map((item) => {
                const value = `${item.kind}:${item.id}`;
                return (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--violet-200)] bg-white px-3 has-[:checked]:ring-2 has-[:checked]:ring-[var(--violet-600)]">
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-xs text-[var(--text-secondary)]">v{item.version}</span>
                    <input
                      className="sr-only"
                      type="radio"
                      aria-label={`${item.name} · v${item.version} · ${item.source}`}
                      checked={ruleValue === value}
                      onChange={() => chooseRules(value)}
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>

          {selected ? (
            <section className="rounded-[var(--radius-control)] bg-white p-4">
              <p className="text-xs font-semibold text-[var(--violet-600)]">{selected.source}</p>
              <h3 className="mt-1 text-lg font-semibold">{selected.name}中的你</h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">现实优势与限制将在这组规则中获得新的表达。</p>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-semibold">查看完整世界规则</summary>
                <dl className="mt-3 grid gap-2 text-[var(--text-secondary)]">
                  {(Object.keys(RULE_LABELS) as Array<keyof WorldRules>).map((key) => (
                    <div key={key}>
                      <dt className="inline font-semibold">{RULE_LABELS[key]}：</dt>
                      <dd className="inline">{selected.rules[key]}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </section>
          ) : null}

          <Button variant="secondary" onClick={() => setEditing((value) => !value)}>编辑自定义世界</Button>
          {editing ? (
            <RuleEditor onCreated={(item) => {
              setAvailableCustom((items) => [...items, item]);
              setRuleValue(`custom:${item.id}`);
              if (snapshot) setMappings(proposeWorldMappings(snapshot, item.rules));
              setEditing(false);
            }} />
          ) : null}

          <label className="grid gap-2 text-sm font-semibold">
            世界线名称
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3" placeholder="例如：符文学院的另一条路" />
          </label>
          {!ready ? <p className="text-xs text-[var(--text-secondary)]">确认至少一项优势与一项限制后即可开启。</p> : null}
          {error ? <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] p-3 text-sm text-[var(--danger)]">{error}</p> : null}
          {status ? <p role="status" className="rounded-[var(--radius-control)] bg-[var(--brand-soft)] p-3 text-sm">{status}</p> : null}
          <Button size="lg" loading={loading} disabled={!ready} onClick={launch}>开启 Worldline</Button>
        </div>

        <div className="min-w-0 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-7 lg:max-h-[calc(100dvh-13rem)] lg:overflow-y-auto">
          {selected && snapshot ? <MappingReview mappings={mappings} onChange={setMappings} /> : null}
        </div>
      </div>
    </section>
  );
}
