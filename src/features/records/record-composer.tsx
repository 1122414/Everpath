"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Path } from "@/features/paths/types";

import { createRecord, type RecordActionResult } from "./actions";
import { RecordCard } from "./record-card";
import {
  RECORD_TYPE_LABELS,
  RECORD_TYPES,
  type LifeRecord,
  type RecordType,
} from "./types";

export function initialRecordPathIds(defaultPathId?: string) {
  return defaultPathId ? [defaultPathId] : [];
}

type RecordComposerProps = {
  paths: Array<Pick<Path, "id" | "title">>;
  recentRecords: LifeRecord[];
  presentation: "dialog" | "drawer";
  defaultPathId?: string;
};

function ComposerForm({
  paths,
  recentRecords,
  defaultPathId,
  onSaved,
}: Omit<RecordComposerProps, "presentation"> & { onSaved: () => void }) {
  const [type, setType] = useState<RecordType>("trace");
  const [content, setContent] = useState("");
  const [happenedAt, setHappenedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [pathIds, setPathIds] = useState(() => initialRecordPathIds(defaultPathId));
  const [result, setResult] = useState<RecordActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = await createRecord(formData);
      setResult(nextResult);
      if (nextResult.ok) {
        setContent("");
        setPathIds(initialRecordPathIds(defaultPathId));
        onSaved();
      } else {
        setType(nextResult.values.type);
        setContent(nextResult.values.content);
        setHappenedAt(nextResult.values.happenedAt);
        setPathIds(nextResult.values.pathIds);
      }
    });
  }

  return (
    <div className="grid gap-6">
      <form action={submit} className="grid gap-5" noValidate>
        {!result?.ok && result?.formError ? (
          <p role="alert" className="text-sm text-[var(--danger)]">{result.formError}</p>
        ) : null}
        <label className="grid gap-2 text-sm font-semibold">
          记录类型
          <select
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as RecordType)}
            className="min-h-11 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {RECORD_TYPES.map((value) => (
              <option key={value} value={value}>{RECORD_TYPE_LABELS[value]}</option>
            ))}
          </select>
        </label>
        <Textarea
          label="发生了什么？"
          name="content"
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
        <fieldset className="grid gap-2">
          <legend className="text-sm font-semibold">关联 Path（可选，可多选）</legend>
          {paths.length ? paths.map((path) => (
            <label key={path.id} className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] border border-[var(--border)] px-3 text-sm">
              <input
                type="checkbox"
                name="pathIds"
                value={path.id}
                checked={pathIds.includes(path.id)}
                onChange={(event) =>
                  setPathIds((current) =>
                    event.target.checked
                      ? [...current, path.id]
                      : current.filter((id) => id !== path.id),
                  )
                }
                className="size-4 accent-[var(--brand-primary)]"
              />
              {path.title}
            </label>
          )) : (
            <p className="text-sm text-[var(--text-secondary)]">还没有可关联的 Path。</p>
          )}
        </fieldset>
        <Button type="submit" loading={isPending}>保存记录</Button>
      </form>

      {recentRecords.length ? (
        <section aria-labelledby="recent-records-heading" className="grid gap-3 border-t border-[var(--border)] pt-5">
          <h3 id="recent-records-heading" className="font-semibold">最近记录</h3>
          {recentRecords.map((record) => <RecordCard key={record.id} record={record} />)}
        </section>
      ) : null}
    </div>
  );
}

export function RecordComposer(props: RecordComposerProps) {
  const [open, setOpen] = useState(false);
  const trigger = <Button className="whitespace-nowrap">+ 记录</Button>;
  const form = (
    <ComposerForm
      paths={props.paths}
      recentRecords={props.recentRecords}
      defaultPathId={props.defaultPathId}
      onSaved={() => setOpen(false)}
    />
  );

  if (props.presentation === "drawer") {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent>
          <div className="mb-5 pr-10">
            <DrawerTitle className="text-xl font-semibold">发生了什么？</DrawerTitle>
            <DrawerDescription className="mt-2 text-sm text-[var(--text-secondary)]">
              留下一条真实变化，也可以关联到多条 Path。
            </DrawerDescription>
          </div>
          {form}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>发生了什么？</DialogTitle>
          <DialogDescription>留下一条真实变化，也可以关联到多条 Path。</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
