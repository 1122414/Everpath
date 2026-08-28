"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  completeOnboarding,
  type OnboardingActionResult,
} from "./actions";

type OnboardingFormProps = {
  initialValues?: {
    nickname?: string;
    lifeStage?: string;
    currentSelf?: string;
  };
};

export function OnboardingForm({ initialValues }: OnboardingFormProps) {
  const [result, setResult] = useState<OnboardingActionResult | null>(null);
  const [values, setValues] = useState({
    nickname: initialValues?.nickname ?? "",
    lifeStage: initialValues?.lifeStage ?? "",
    currentSelf: initialValues?.currentSelf ?? "",
  });
  const [isPending, startTransition] = useTransition();

  function update(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = await completeOnboarding(formData);
      setResult(nextResult);
      setValues(nextResult.values);
    });
  }

  return (
    <form action={submit} className="grid gap-5" noValidate>
      {result?.formError ? (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] bg-[color-mix(in_srgb,var(--danger)_10%,white)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {result.formError}
        </p>
      ) : null}

      <Input
        label="昵称"
        name="nickname"
        autoComplete="nickname"
        value={values.nickname}
        onChange={(event) => update("nickname", event.target.value)}
        error={result?.fieldErrors.nickname?.[0]}
        required
      />
      <Input
        label="当前人生阶段（可选）"
        name="lifeStage"
        placeholder="例如：职业探索期"
        value={values.lifeStage}
        onChange={(event) => update("lifeStage", event.target.value)}
        error={result?.fieldErrors.lifeStage?.[0]}
      />
      <Textarea
        label="现在的我（可选）"
        name="currentSelf"
        placeholder="用一两句话写下此刻的状态"
        value={values.currentSelf}
        onChange={(event) => update("currentSelf", event.target.value)}
        error={result?.fieldErrors.currentSelf?.[0]}
      />

      <Button type="submit" size="lg" loading={isPending}>
        开始记录我的路
      </Button>
    </form>
  );
}
