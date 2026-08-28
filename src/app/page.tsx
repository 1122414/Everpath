export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-6 py-16 text-[var(--foreground)]">
      <section className="w-full max-w-3xl rounded-3xl border border-black/10 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold tracking-[0.2em] text-emerald-900">
          EVERPATH
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          万径 Everpath
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
          Phase 0 工程基线。产品范围、设计规范与实施计划已经进入仓库，应用功能将在验证基线完成后逐步实现。
        </p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm text-zinc-700">
          <span className="rounded-full bg-emerald-50 px-4 py-2">Next.js</span>
          <span className="rounded-full bg-emerald-50 px-4 py-2">TypeScript</span>
          <span className="rounded-full bg-emerald-50 px-4 py-2">Tailwind CSS</span>
        </div>
      </section>
    </main>
  );
}
