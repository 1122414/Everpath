"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { worldlineSessionSchema } from "./schema";
import {
  WORLD_PRESET_DESCRIPTIONS,
  WORLD_PRESET_LABELS,
  WORLD_PRESETS,
  type WorldPreset,
  type WorldlineSession,
} from "./types";
import { WorldlineResult } from "./worldline-result";

export function WorldSelector({
  initialSession,
}: {
  initialSession: WorldlineSession | null;
}) {
  const [presetWorld, setPresetWorld] = useState<WorldPreset>("magic");
  const [session, setSession] = useState(initialSession);
  const [selecting, setSelecting] = useState(!initialSession);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/worldline-lite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ presetWorld }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "object" &&
          body.error !== null &&
          "message" in body.error &&
          typeof body.error.message === "string"
            ? body.error.message
            : "推演失败，请稍后重试。";
        throw new Error(message);
      }
      const parsed = worldlineSessionSchema.safeParse(
        typeof body === "object" && body !== null && "session" in body
          ? body.session
          : null,
      );
      if (!parsed.success) throw new Error("推演结果无法读取，请重新尝试。");
      setSession(parsed.data);
      setSelecting(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "推演失败，请稍后重试。");
    } finally {
      setIsLoading(false);
    }
  }

  if (session && !selecting) {
    return (
      <div className="grid gap-5">
        <WorldlineResult session={session} />
        <Button variant="secondary" onClick={() => setSelecting(true)}>
          再看一条世界线
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-7">
      <fieldset className="grid gap-4">
        <legend className="text-xl font-semibold">选择一个预设世界</legend>
        <div className="mt-2 grid gap-3 md:grid-cols-3">
          {WORLD_PRESETS.map((preset) => (
            <label
              key={preset}
              className="grid cursor-pointer gap-2 rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--bg-surface)] p-5 has-[:checked]:bg-[var(--violet-100)] has-[:checked]:ring-2 has-[:checked]:ring-[var(--violet-600)]"
            >
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="presetWorld"
                  value={preset}
                  checked={presetWorld === preset}
                  onChange={() => setPresetWorld(preset)}
                />
                {WORLD_PRESET_LABELS[preset]}
              </span>
              <span className="text-sm leading-6 text-[var(--text-secondary)]">
                {WORLD_PRESET_DESCRIPTIONS[preset]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] px-4 py-3 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button size="lg" loading={isLoading} onClick={generate}>
          {error ? "再次尝试" : "开始短推演"}
        </Button>
        {session ? (
          <Button variant="ghost" size="lg" onClick={() => setSelecting(false)}>
            返回上次结果
          </Button>
        ) : null}
      </div>

      {session ? <WorldlineResult session={session} /> : null}
    </div>
  );
}
