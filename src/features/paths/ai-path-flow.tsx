"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { requestAiPathDraft } from "./ai-draft-client";
import type { EditablePathDraft } from "./ai-draft-schema";
import { PathForm } from "./path-form";

type Mode = "prompt" | "draft" | "manual";

export function AiPathFlow() {
  const [mode, setMode] = useState<Mode>("prompt");
  const [goal, setGoal] = useState("");
  const [currentLevel, setCurrentLevel] = useState("");
  const [targetState, setTargetState] = useState("");
  const [timeCommitment, setTimeCommitment] = useState("");
  const [draft, setDraft] = useState<EditablePathDraft | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generateDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsGenerating(true);
    setError(null);

    try {
      const nextDraft = await requestAiPathDraft({
        goal,
        currentLevel,
        targetState,
        timeCommitment,
      });
      setDraft(nextDraft);
      setMode("draft");
    } catch {
      setDraft(null);
      setError("草案生成失败了，你仍然可以手动建立 Path。");
      setMode("manual");
    } finally {
      setIsGenerating(false);
    }
  }

  if (mode === "draft" && draft) {
    return (
      <section className="grid gap-6" aria-labelledby="draft-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--brand-primary)]">AI 草案已生成</p>
            <h2 id="draft-heading" className="mt-1 text-2xl font-semibold">
              编辑 Path 草案
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              这是可编辑草案。只有点击确认后，Path 才会被正式建立。
            </p>
          </div>
          <Button variant="ghost" onClick={() => setMode("prompt")}>
            重新描述目标
          </Button>
        </div>
        <PathForm initialValues={draft} />
      </section>
    );
  }

  if (mode === "manual") {
    return (
      <section className="grid gap-6" aria-labelledby="manual-heading">
        {error ? (
          <p
            role="alert"
            className="rounded-[var(--radius-control)] bg-[var(--coral-100)] px-4 py-3 text-sm text-[var(--danger)]"
          >
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--brand-primary)]">完全由你决定</p>
            <h2 id="manual-heading" className="mt-1 text-2xl font-semibold">
              手动建立 Path
            </h2>
          </div>
          <Button variant="ghost" onClick={() => setMode("prompt")}>
            返回重试 AI
          </Button>
        </div>
        <PathForm initialValues={{ goal }} />
      </section>
    );
  }

  return (
    <section className="grid gap-6" aria-labelledby="ai-path-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">从一句真实目标开始</p>
        <h2 id="ai-path-heading" className="mt-1 text-2xl font-semibold">
          生成一份可编辑的 Path 草案
        </h2>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          三个补充问题都可跳过。AI 只负责起草阶段，不会替你创建 Path 或决定进境。
        </p>
      </div>

      <form
        onSubmit={generateDraft}
        className="grid gap-5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <Textarea
          label="你想沿着这条路抵达哪里？"
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          placeholder="例如：完成并公开一组短篇作品"
          maxLength={500}
          required
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Input
            label="你现在在哪个位置？（可选）"
            value={currentLevel}
            onChange={(event) => setCurrentLevel(event.target.value)}
            maxLength={300}
          />
          <Input
            label="你希望最终达到什么状态？（可选）"
            value={targetState}
            onChange={(event) => setTargetState(event.target.value)}
            maxLength={300}
          />
        </div>
        <Input
          label="你每周愿意投入多少时间？（可选）"
          value={timeCommitment}
          onChange={(event) => setTimeCommitment(event.target.value)}
          maxLength={200}
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" size="lg" loading={isGenerating}>
            生成 Path 草案
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            onClick={() => {
              setError(null);
              setMode("manual");
            }}
          >
            直接手动建立
          </Button>
        </div>
      </form>
    </section>
  );
}
