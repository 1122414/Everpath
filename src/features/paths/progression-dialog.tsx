"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { progressPath, type ProgressionActionResult } from "./actions";
import type { PathStage, TraceRecord } from "./types";

export function ProgressionDialog({
  pathId,
  targetStage,
  traces,
}: {
  pathId: string;
  targetStage: PathStage;
  traces: TraceRecord[];
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [happenedAt, setHappenedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedTraceIds, setSelectedTraceIds] = useState<string[]>([]);
  const [result, setResult] = useState<ProgressionActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = await progressPath(formData);
      setResult(nextResult);
      if (nextResult.ok) {
        setOpen(false);
        setReason("");
        setSelectedTraceIds([]);
      } else {
        setReason(nextResult.values.reason);
        setHappenedAt(nextResult.values.happenedAt);
        setSelectedTraceIds(nextResult.values.traceIds);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>我认为可以进境</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>进境到“{targetStage.title}”</DialogTitle>
          <DialogDescription>
            由你确认是否已经抵达下一阶段。理由会作为历史保留。
          </DialogDescription>
        </DialogHeader>
        <form action={submit} className="grid gap-5" noValidate>
          <input type="hidden" name="pathId" value={pathId} />
          <input type="hidden" name="targetStageId" value={targetStage.id} />
          {!result?.ok && result?.formError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">{result.formError}</p>
          ) : null}
          <Textarea
            label="我认为可以进境，因为"
            name="reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            error={!result?.ok ? result?.fieldErrors.reason?.[0] : undefined}
            required
          />
          <Input
            label="进境日期"
            name="happenedAt"
            type="date"
            value={happenedAt}
            onChange={(event) => setHappenedAt(event.target.value)}
            error={!result?.ok ? result?.fieldErrors.happenedAt?.[0] : undefined}
            required
          />
          <fieldset className="grid gap-3">
            <legend className="text-sm font-semibold">关联足迹证据（可选）</legend>
            {traces.length ? traces.map((trace) => (
              <label key={trace.id} className="flex min-h-11 items-start gap-3 rounded-[var(--radius-control)] border border-[var(--border)] p-3 text-sm">
                <input
                  type="checkbox"
                  name="traceIds"
                  value={trace.id}
                  checked={selectedTraceIds.includes(trace.id)}
                  onChange={(event) =>
                    setSelectedTraceIds((current) =>
                      event.target.checked
                        ? [...current, trace.id]
                        : current.filter((id) => id !== trace.id),
                    )
                  }
                  className="mt-1 size-4 accent-[var(--brand-primary)]"
                />
                <span>{trace.content}</span>
              </label>
            )) : (
              <p className="text-sm text-[var(--text-secondary)]">目前没有可关联的足迹。</p>
            )}
          </fieldset>
          <DialogFooter>
            <Button type="submit" loading={isPending}>确认进境</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
