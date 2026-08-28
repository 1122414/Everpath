import { requireCompletedProfile } from "@/features/auth/queries";

export default async function NowPage() {
  const profile = await requireCompletedProfile();

  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
      <p className="text-sm font-semibold text-[var(--brand-primary)]">此刻的我</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        你好，{profile.nickname}
      </h1>
      <p className="mt-3 max-w-2xl leading-7 text-[var(--text-secondary)]">
        你的基础档案已保存。接下来可以建立第一条 Path，把长期变化留在一条可回看的路上。
      </p>
    </section>
  );
}
