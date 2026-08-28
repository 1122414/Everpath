"use client";

import { Button } from "@/components/ui/button";

export function RouteLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto grid min-h-64 max-w-3xl place-items-center rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-soft)] p-8 text-center"
    >
      <div>
        <span
          aria-hidden="true"
          className="mx-auto block size-8 animate-pulse rounded-full bg-[var(--brand-soft)] motion-reduce:animate-none"
        />
        <h1 className="mt-4 text-xl font-semibold">{label}</h1>
      </div>
    </div>
  );
}

export function RouteError({ message, reset }: { message: string; reset: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto grid min-h-64 max-w-3xl place-items-center rounded-[var(--radius-card)] border border-[var(--coral-500)] bg-[var(--coral-100)] p-8 text-center"
    >
      <div>
        <h1 className="text-2xl font-semibold">暂时无法打开这里</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{message}</p>
        <Button className="mt-5" variant="secondary" onClick={reset}>
          重新加载
        </Button>
      </div>
    </div>
  );
}
