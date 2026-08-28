export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-6 py-16 text-[var(--text-primary)]">
      <section className="w-full max-w-3xl rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-8 shadow-[var(--shadow-card)] sm:p-12">
        <p className="text-sm font-semibold tracking-[0.2em] text-[var(--brand-primary)]">
          EVERPATH
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          万径 Everpath
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--text-secondary)]">
          Phase 0 已就绪。产品范围、设计规范与实施计划已经进入仓库，应用功能将在验证基线完成后逐步实现。
        </p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm text-[var(--brand-primary)]">
          <span className="rounded-full bg-[var(--brand-soft)] px-4 py-2">Next.js</span>
          <span className="rounded-full bg-[var(--brand-soft)] px-4 py-2">TypeScript</span>
          <span className="rounded-full bg-[var(--brand-soft)] px-4 py-2">Tailwind CSS</span>
        </div>
      </section>
    </main>
  );
}
