import type { HomeProfile } from "./types";

export function CurrentSelf({ profile }: { profile: HomeProfile }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
      <p className="text-xs font-semibold tracking-wide text-[var(--brand-primary)]">此刻的我</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">你好，{profile.nickname}</h1>
      <p className="mt-3 text-sm font-semibold text-[var(--text-secondary)]">
        {profile.lifeStage ?? "还没有填写人生阶段"}
      </p>
      <p className="mt-2 line-clamp-2 text-base leading-7">
        {profile.currentSelf ?? "你可以在基础档案中补充一句“现在的我”。"}
      </p>
    </section>
  );
}
