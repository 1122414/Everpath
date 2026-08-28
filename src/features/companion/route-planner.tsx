"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { confirmRoutePlan } from "./actions";
import { requestRoutePlan } from "./api-client";
import type { RoutePlanDraft } from "./schemas";
import {
  LEARNING_PREFERENCES,
  LEARNING_PREFERENCE_LABELS,
  type LearningPreference,
} from "./types";

export function RoutePlanner({
  pathId,
  pathTitle,
  currentGoal,
  currentStagePosition,
}: {
  pathId: string;
  pathTitle: string;
  currentGoal: string;
  currentStagePosition: number;
}) {
  const [currentLevel, setCurrentLevel] = useState("");
  const [weeklyMinutes, setWeeklyMinutes] = useState("180");
  const [learningPreference, setLearningPreference] =
    useState<LearningPreference>("mixed");
  const [relevantExperience, setRelevantExperience] = useState("");
  const [draft, setDraft] = useState<RoutePlanDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isConfirming, startConfirming] = useTransition();

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsGenerating(true);
    try {
      const nextDraft = await requestRoutePlan({
        pathId,
        context: {
          currentLevel,
          weeklyMinutes: Number(weeklyMinutes),
          learningPreference,
          relevantExperience,
        },
      });
      setDraft(nextDraft);
    } catch {
      setError("路线草案生成失败，请重试或保留原路线。");
    } finally {
      setIsGenerating(false);
    }
  }

  function updateStage(
    index: number,
    field: "title" | "learningContent" | "practiceActions" | "evidenceGuidance",
    value: string,
  ) {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        stages: current.stages.map((stage, stageIndex) =>
          stageIndex === index
            ? {
                ...stage,
                [field]: field === "practiceActions"
                  ? value.split("\n")
                  : value,
              }
            : stage,
        ),
      };
    });
  }

  function submitConfirmation(formData: FormData) {
    setError(null);
    setSuccess(null);
    startConfirming(async () => {
      const result = await confirmRoutePlan(formData);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSuccess("路线已更新，并保留了旧版本。");
      setDraft(null);
    });
  }

  if (draft) {
    return (
      <section className="grid gap-5" aria-labelledby="route-draft-heading">
        <div>
          <p className="text-sm font-semibold text-[var(--brand-primary)]">AI Draft · 尚未写入正式路线</p>
          <h3 id="route-draft-heading" className="mt-1 text-2xl font-semibold">编辑路线草案</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{draft.contextSummary}</p>
        </div>
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        <form action={submitConfirmation} className="grid gap-5" noValidate>
          <input type="hidden" name="pathId" value={pathId} />
          <input type="hidden" name="title" value={pathTitle} />
          <input
            type="hidden"
            name="currentStagePosition"
            value={Math.min(currentStagePosition, draft.stages.length)}
          />
          <input type="hidden" name="currentLevel" value={currentLevel} />
          <input type="hidden" name="weeklyMinutes" value={weeklyMinutes} />
          <input type="hidden" name="learningPreference" value={learningPreference} />
          <input type="hidden" name="relevantExperience" value={relevantExperience} />
          <input type="hidden" name="reason" value="确认 AI 路线规划草案" />
          <Textarea
            label="路线目标"
            name="goal"
            value={draft.goal}
            onChange={(event) =>
              setDraft((current) => current ? { ...current, goal: event.target.value } : current)
            }
            required
          />
          <div>
            <p className="text-sm font-semibold">能力拆解</p>
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="能力拆解">
              {draft.capabilities.map((capability) => (
                <li key={capability} className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-sm">{capability}</li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4">
            {draft.stages.map((stage, index) => (
              <article key={stage.order} className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                <h4 className="font-semibold">规划阶段 {index + 1}</h4>
                <Input
                  label={`规划阶段 ${index + 1} 名称`}
                  name="stageTitle"
                  value={stage.title}
                  onChange={(event) => updateStage(index, "title", event.target.value)}
                  required
                />
                <Textarea
                  label={`规划阶段 ${index + 1} 学习内容`}
                  name="stageLearningContent"
                  value={stage.learningContent}
                  onChange={(event) => updateStage(index, "learningContent", event.target.value)}
                  required
                />
                <Textarea
                  label={`规划阶段 ${index + 1} 实践行动`}
                  name="stagePracticeActions"
                  description="每行一项，最多三项。"
                  value={stage.practiceActions.join("\n")}
                  onChange={(event) => updateStage(index, "practiceActions", event.target.value)}
                  required
                />
                <Textarea
                  label={`规划阶段 ${index + 1} 验收建议`}
                  name="stageEvidenceGuidance"
                  value={stage.evidenceGuidance}
                  onChange={(event) => updateStage(index, "evidenceGuidance", event.target.value)}
                  required
                />
              </article>
            ))}
          </div>
          {draft.uncertainties.length ? (
            <div className="rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-4 text-sm text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">仍需验证</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {draft.uncertainties.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" loading={isConfirming}>确认并更新路线</Button>
            <Button type="button" variant="secondary" onClick={() => { setDraft(null); setError(null); }}>
              保留原路线
            </Button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="grid gap-5" aria-labelledby="route-planner-heading">
      <div>
        <h3 id="route-planner-heading" className="text-xl font-semibold">重新规划这条路</h3>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          基于当前阶段和有限近期足迹生成可编辑草案。确认前不会修改正式 Path。
        </p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          当前目标：{currentGoal}
        </p>
      </div>
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {success ? <p role="status" className="text-sm font-semibold text-[var(--brand-primary)]">{success}</p> : null}
      <form onSubmit={generate} className="grid gap-4" noValidate>
        <Textarea
          label="我现在的水平"
          value={currentLevel}
          onChange={(event) => setCurrentLevel(event.target.value)}
          required
        />
        <Input
          label="每周可投入分钟数"
          type="number"
          min={15}
          max={2400}
          value={weeklyMinutes}
          onChange={(event) => setWeeklyMinutes(event.target.value)}
          required
        />
        <label className="grid gap-2 text-sm font-semibold">
          偏好的学习方式
          <select
            aria-label="偏好的学习方式"
            value={learningPreference}
            onChange={(event) => setLearningPreference(event.target.value as LearningPreference)}
            className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 shadow-[var(--shadow-control)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {LEARNING_PREFERENCES.map((preference) => (
              <option key={preference} value={preference}>{LEARNING_PREFERENCE_LABELS[preference]}</option>
            ))}
          </select>
        </label>
        <Textarea
          label="已有相关经验"
          value={relevantExperience}
          onChange={(event) => setRelevantExperience(event.target.value)}
          required
        />
        <Button type="submit" loading={isGenerating}>生成新路线草案</Button>
      </form>
    </section>
  );
}
