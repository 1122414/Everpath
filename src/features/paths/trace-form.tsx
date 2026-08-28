"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { createTrace, type TraceActionResult } from "./actions";

export function TraceForm({
  pathId,
  initialContent = "",
}: {
  pathId: string;
  initialContent?: string;
}) {
  const [content, setContent] = useState(initialContent);
  const [happenedAt, setHappenedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [result, setResult] = useState<TraceActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = await createTrace(formData);
      setResult(nextResult);
      if (nextResult.ok) {
        setContent("");
      } else {
        setContent(nextResult.values.content);
        setHappenedAt(nextResult.values.happenedAt);
      }
    });
  }

  return (
    <form action={submit} className="grid gap-4 rounded-[var(--radius-card)] bg-[var(--bg-surface-soft)] p-4" noValidate>
      <input type="hidden" name="pathId" value={pathId} />
      {!result?.ok && result?.formError ? (
        <p role="alert" className="text-sm text-[var(--danger)]">{result.formError}</p>
      ) : null}
      <Textarea
        label="记录一条足迹"
        name="content"
        placeholder="这次真实发生了什么？"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        error={!result?.ok ? result?.fieldErrors.content?.[0] : undefined}
        required
      />
      <Input
        label="发生日期"
        name="happenedAt"
        type="date"
        value={happenedAt}
        onChange={(event) => setHappenedAt(event.target.value)}
        error={!result?.ok ? result?.fieldErrors.happenedAt?.[0] : undefined}
        required
      />
      <Button type="submit" loading={isPending}>保存足迹</Button>
    </form>
  );
}
