"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  appendBeliefVersion,
  createBeliefTopic,
  decideBeliefTopicSuggestion,
  type ProfileActionResult,
} from "./actions";
import type {
  BeliefRecordOption,
  BeliefTopic,
  BeliefTopicSuggestion,
} from "./types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

function RecordSelect({ records }: { records: BeliefRecordOption[] }) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      关联已有信念记录（可选）
      <select name="recordId" defaultValue="" className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3">
        <option value="">不关联记录</option>
        {records.map((record) => (
          <option key={record.id} value={record.id}>
            {formatDate(record.happenedAt)} · {record.content.slice(0, 60)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function BeliefHistory({
  topics,
  suggestions,
  beliefRecords,
  loadError = false,
}: {
  topics: BeliefTopic[];
  suggestions: BeliefTopicSuggestion[];
  beliefRecords: BeliefRecordOption[];
  loadError?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(action: (formData: FormData) => Promise<ProfileActionResult>, formData: FormData) {
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const result = await action(formData);
      if (!result.ok) return setError(result.message);
      setStatus("信念版本已更新。旧版本仍完整保留。");
      router.refresh();
    });
  }

  function decide(suggestionId: string, decision: "merge" | "separate", formData: FormData) {
    formData.set("suggestionId", suggestionId);
    formData.set("decision", decision);
    submit(decideBeliefTopicSuggestion, formData);
  }

  return (
    <section className="grid gap-6" aria-labelledby="belief-history-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">Digital Self · 可追溯的信念</p>
        <h2 id="belief-history-heading" className="mt-2 text-2xl font-semibold">信念版本</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
          修正会追加新版本并关闭上一段有效时间，不会覆盖你当时真实相信过的内容。
        </p>
      </div>

      {loadError ? (
        <p role="alert" className="rounded-[var(--radius-control)] border border-[var(--danger)] p-4 text-sm text-[var(--danger)]">
          信念版本暂时无法读取；人生记录仍保持原样。
        </p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {status ? <p role="status" className="text-sm font-semibold text-[var(--brand-primary)]">{status}</p> : null}

      {suggestions.map((suggestion) => (
        <article key={suggestion.id} className="grid gap-3 rounded-[var(--radius-control)] border border-[var(--brand-primary)] bg-[var(--brand-soft)] p-5">
          <h3 className="font-semibold">这条信念属于「{suggestion.suggestedTopicTitle}」吗？</h3>
          <p className="leading-7">{suggestion.proposedContent}</p>
          <p className="text-sm text-[var(--text-secondary)]">只有你的选择会改变版本历史。</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <form action={(formData) => decide(suggestion.id, "merge", formData)}>
              <Button type="submit" size="sm" loading={isPending}>作为同一主题的新版本</Button>
            </form>
            <form action={(formData) => decide(suggestion.id, "separate", formData)}>
              <Button type="submit" size="sm" variant="secondary" disabled={isPending}>分开保留为新主题</Button>
            </form>
          </div>
        </article>
      ))}

      {!topics.length && !loadError ? (
        <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-strong)] p-5">
          <p className="font-semibold">还没有信念主题</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">可以直接建立，也可以关联一条已有的信念人生记录。</p>
        </div>
      ) : (
        <div className="grid gap-5">
          {topics.map((topic) => (
            <article key={topic.id} className="grid gap-5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div>
                <h3 className="text-xl font-semibold">{topic.title}</h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">主题：{topic.normalizedTopic}</p>
              </div>
              <ol className="grid gap-4">
                {topic.versions.map((version) => (
                  <li key={version.id} className="grid gap-2 border-l-2 border-[var(--border-strong)] pl-4">
                    <p className="text-xs font-semibold text-[var(--brand-primary)]">
                      v{version.versionNumber} · {version.changeKind === "introduced" ? "引入" : "修正"} · {formatDate(version.effectiveFrom)}{version.effectiveTo ? "" : " · 当前"}
                    </p>
                    <p className="leading-7">{version.content}</p>
                    {version.sources.map((source) => source.available ? (
                      <Link key={source.id} href="/life" className="text-sm text-[var(--text-secondary)] underline underline-offset-4">
                        来源：{source.label}
                      </Link>
                    ) : <p key={source.id} className="text-sm text-[var(--text-secondary)]">来源已删除或不可用</p>)}
                  </li>
                ))}
              </ol>
              <form action={(formData) => {
                formData.set("topicId", topic.id);
                submit(appendBeliefVersion, formData);
              }} className="grid gap-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Textarea label={`为「${topic.title}」追加版本`} name="content" maxLength={500} required /></div>
                <Input label="新版本生效日期" name="effectiveFrom" type="date" required />
                <RecordSelect records={beliefRecords} />
                <div className="sm:col-span-2"><Button type="submit" size="sm" loading={isPending}>追加信念版本</Button></div>
              </form>
            </article>
          ))}
        </div>
      )}

      <form action={(formData) => submit(createBeliefTopic, formData)} className="grid gap-4 rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><h3 className="font-semibold">建立新的信念主题</h3></div>
        <Input label="主题名称" name="title" maxLength={160} required />
        <Input label="规范主题" name="normalizedTopic" maxLength={160} required />
        <div className="sm:col-span-2"><Textarea label="此刻的信念" name="content" maxLength={500} required /></div>
        <Input label="生效日期" name="effectiveFrom" type="date" required />
        <RecordSelect records={beliefRecords} />
        <div className="sm:col-span-2"><Button type="submit" loading={isPending}>建立信念主题</Button></div>
      </form>
    </section>
  );
}
