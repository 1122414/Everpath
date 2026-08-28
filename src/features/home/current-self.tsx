import type { HomeProfile } from "./types";

export function CurrentSelf({ profile }: { profile: HomeProfile }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
      <p className="text-sm font-semibold text-[var(--brand-primary)]">此刻的我</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">你好，{profile.nickname}</h1>
      <p className="mt-5 text-sm font-semibold text-[var(--text-secondary)]">
        {profile.lifeStage ?? "还没有填写人生阶段"}
      </p>
      <p className="mt-3 max-w-3xl text-lg leading-8">
        {profile.currentSelf ?? "你可以在基础档案中补充一句“现在的我”。"}
      </p>
    </section>
  );
}
