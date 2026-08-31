"use client";

import { KeyRound, ShieldCheck } from "lucide-react";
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

import {
  deletePersonalOpenAiCredential,
  savePersonalOpenAiCredential,
  type CredentialActionResult,
  type PersonalOpenAiCredentialStatus,
} from "./actions";

function validationTime(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return null;
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Shanghai",
  }).format(date);
}

export function PersonalOpenAiKeyForm({
  initialStatus,
}: {
  initialStatus: PersonalOpenAiCredentialStatus;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [apiKey, setApiKey] = useState("");
  const [result, setResult] = useState<CredentialActionResult | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const lastValidated = validationTime(status.validatedAt);

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = await savePersonalOpenAiCredential(formData);
      setResult(nextResult);
      if (nextResult.ok) {
        setStatus(nextResult.status);
        setApiKey("");
      }
    });
  }

  function removeCredential() {
    startTransition(async () => {
      const nextResult = await deletePersonalOpenAiCredential();
      setResult(nextResult);
      if (nextResult.ok) {
        setStatus(nextResult.status);
        setApiKey("");
        setDeleteOpen(false);
      }
    });
  }

  return (
    <section
      aria-labelledby="openai-settings-heading"
      className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
    >
      <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(15rem,0.75fr)]">
        <div className="grid content-start gap-6 p-5 sm:p-7 lg:p-8">
          <div className="grid gap-2">
            <p className="text-xs font-semibold tracking-[0.14em] text-[var(--brand-primary)]">
              AI SERVICE
            </p>
            <h2 id="openai-settings-heading" className="text-2xl font-semibold tracking-tight">
              OpenAI 服务
            </h2>
            <p className="max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
              使用你自己的 Key 调用现有 AI 功能；未配置时继续使用服务器默认配置。
            </p>
          </div>

          {result ? (
            <p
              role={result.ok ? "status" : "alert"}
              className={result.ok
                ? "rounded-[var(--radius-control)] bg-[var(--brand-soft)] px-4 py-3 text-sm text-[var(--brand-primary)]"
                : "rounded-[var(--radius-control)] bg-[color-mix(in_srgb,var(--danger)_10%,white)] px-4 py-3 text-sm text-[var(--danger)]"}
            >
              {result.message}
            </p>
          ) : null}

          <form action={submit} className="grid gap-4" noValidate>
            <Input
              label="OpenAI API Key"
              name="apiKey"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              description="保存前会先验证；完整 Key 不会再次显示。"
              error={result && !result.ok ? result.fieldErrors?.apiKey?.[0] : undefined}
              maxLength={512}
              required
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={isPending}>
                {status.configured ? "验证并更新" : "验证并保存"}
              </Button>
              {status.configured ? (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                  <DialogTrigger asChild>
                    <Button type="button" variant="secondary" disabled={isPending}>
                      删除个人 Key
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>删除个人 Key？</DialogTitle>
                      <DialogDescription>
                        删除后会改用服务器默认配置；如果默认配置不可用，AI 功能会暂停。
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)}>
                        取消
                      </Button>
                      <Button type="button" variant="danger" loading={isPending} onClick={removeCredential}>
                        确认删除
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              ) : null}
            </div>
          </form>
        </div>

        <aside className="grid content-start gap-5 border-t border-[var(--border)] bg-[var(--bg-surface-soft)] p-5 sm:p-7 lg:border-l lg:border-t-0 lg:p-8">
          <div className="grid gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <KeyRound aria-hidden="true" className="size-4 text-[var(--brand-primary)]" />
              连接状态
            </div>
            {status.configured ? (
              <div className="grid gap-1">
                <p className="font-semibold text-[var(--brand-primary)]">
                  已配置 · ••••{status.keyHint}
                </p>
                {lastValidated ? (
                  <p className="text-xs text-[var(--text-secondary)]">验证于 {lastValidated}</p>
                ) : null}
              </div>
            ) : (
              <p className="font-semibold text-[var(--text-primary)]">
                {status.fallbackAvailable ? "服务器默认配置可用" : "尚未配置 AI"}
              </p>
            )}
          </div>

          <div className="flex gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--brand-primary)]" />
            <p className="text-xs leading-5 text-[var(--text-secondary)]">
              Key 在服务端加密保存，只用于你的 AI 请求。
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
