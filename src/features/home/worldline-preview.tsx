import Link from "next/link";

export function WorldlinePreview() {
  return (
    <section className="rounded-[var(--radius-card)] bg-[var(--violet-100)] p-6">
      <p className="text-sm font-semibold text-[var(--violet-600)]">Worldline Lite</p>
      <h2 className="mt-2 text-2xl font-semibold">换一个世界，看见另一种可能</h2>
      <p className="mt-3 leading-7 text-[var(--text-secondary)]">推演只会引用你选择的真实档案，并明确区分虚构内容。</p>
      <Link href="/worldline" className="mt-4 inline-block text-sm font-semibold text-[var(--violet-600)]">进入世界线</Link>
    </section>
  );
}
