"use client";

import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { createPath, type PathActionResult } from "./actions";
import type { EditablePathDraft } from "./ai-draft-schema";
import { PATH_TYPE_LABELS, PATH_TYPES, type PathType } from "./types";
import type { PathTemplateReference } from "@/features/templates/types";

type StageRow = {
  key: string;
  title: string;
  description: string;
  completionCriteria: string;
};

const initialStages: StageRow[] = [
  { key: "stage-1", title: "", description: "", completionCriteria: "" },
  { key: "stage-2", title: "", description: "", completionCriteria: "" },
];

type PathFormInitialValues = Partial<EditablePathDraft>;

export function PathForm({
  initialValues = {},
  templateReference,
}: {
  initialValues?: PathFormInitialValues;
  templateReference?: PathTemplateReference;
}) {
  const initialStageRows =
    initialValues.stages && initialValues.stages.length >= 2
      ? initialValues.stages.map((stage, index) => ({
          key: `initial-${index + 1}`,
          title: stage.title,
          description: stage.description,
          completionCriteria: stage.completionCriteria,
        }))
      : initialStages;
  const nextKey = useRef(initialStageRows.length + 1);
  const [result, setResult] = useState<PathActionResult | null>(null);
  const [title, setTitle] = useState(initialValues.title ?? "");
  const [type, setType] = useState<PathType>(initialValues.type ?? "skill");
  const [goal, setGoal] = useState(initialValues.goal ?? "");
  const [stages, setStages] = useState(initialStageRows);
  const [isPending, startTransition] = useTransition();

  function updateStage(index: number, field: keyof Omit<StageRow, "key">, value: string) {
    setStages((current) =>
      current.map((stage, stageIndex) =>
        stageIndex === index ? { ...stage, [field]: value } : stage,
      ),
    );
  }

  function moveStage(index: number, offset: -1 | 1) {
    setStages((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = await createPath(formData);
      setResult(nextResult);
      setTitle(nextResult.values.title);
      setType(nextResult.values.type);
      setGoal(nextResult.values.goal);
      setStages(
        nextResult.values.stages.map((stage, index) => ({
          key: `returned-${index + 1}`,
          ...stage,
        })),
      );
    });
  }

  return (
    <form action={submit} className="grid gap-8" noValidate>
      {templateReference ? (
        <>
          <input type="hidden" name="templateKey" value={templateReference.key} />
          <input type="hidden" name="templateVersion" value={templateReference.version} />
        </>
      ) : null}
      {result?.formError ? (
        <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] px-4 py-3 text-sm text-[var(--danger)]">
          {result.formError}
        </p>
      ) : null}

      <div className="grid gap-5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <Input
          label="Path 名称"
          name="title"
          placeholder="例如：建立稳定的写作能力"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={result?.fieldErrors.title?.[0]}
          required
        />
        <label className="grid gap-2 text-sm font-semibold text-[var(--text-primary)]">
          Path 类型
          <select
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as PathType)}
            className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-base shadow-[var(--shadow-control)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:text-sm"
          >
            {PATH_TYPES.map((value) => (
              <option key={value} value={value}>
                {PATH_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <Textarea
          label="最终目标"
          name="goal"
          placeholder="描述你希望沿着这条路抵达什么地方"
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          error={result?.fieldErrors.goal?.[0]}
          required
        />
      </div>

      <section aria-labelledby="stages-heading" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="stages-heading" className="text-2xl font-semibold">阶段路线</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">设置 2–8 个属于这条 Path 的阶段。</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const key = `stage-${nextKey.current++}`;
              setStages((current) => [
                ...current,
                { key, title: "", description: "", completionCriteria: "" },
              ]);
            }}
            disabled={stages.length >= 8}
          >
            添加阶段
          </Button>
        </div>

        {result?.fieldErrors.stages?.[0] ? (
          <p role="alert" className="text-sm text-[var(--danger)]">{result.fieldErrors.stages[0]}</p>
        ) : null}

        <div className="grid gap-4">
          {stages.map((stage, index) => (
            <article
              key={stage.key}
              className="grid gap-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">阶段 {index + 1}</h3>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`将阶段 ${index + 1} 上移`}
                    onClick={() => moveStage(index, -1)}
                    disabled={index === 0}
                  >
                    上移
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`将阶段 ${index + 1} 下移`}
                    onClick={() => moveStage(index, 1)}
                    disabled={index === stages.length - 1}
                  >
                    下移
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`移除阶段 ${index + 1}`}
                    onClick={() => setStages((current) => current.filter((_, i) => i !== index))}
                    disabled={stages.length <= 2}
                  >
                    移除
                  </Button>
                </div>
              </div>
              <Input
                label={`阶段 ${index + 1} 名称`}
                name="stageTitle"
                value={stage.title}
                onChange={(event) => updateStage(index, "title", event.target.value)}
                required
              />
              <Textarea
                label="阶段说明（可选）"
                name="stageDescription"
                value={stage.description}
                onChange={(event) => updateStage(index, "description", event.target.value)}
              />
              <Input
                label="我如何知道可以进境（可选）"
                name="stageCompletionCriteria"
                value={stage.completionCriteria}
                onChange={(event) => updateStage(index, "completionCriteria", event.target.value)}
              />
            </article>
          ))}
        </div>
      </section>

      <Button type="submit" size="lg" loading={isPending}>
        确认建立 Path
      </Button>
    </form>
  );
}
