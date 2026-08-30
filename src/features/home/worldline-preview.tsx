import Link from "next/link";

export function WorldlinePreview() {
  return (
    <section className="rounded-[var(--radius-card)] bg-[var(--violet-100)] p-5">
      <p className="text-xs font-semibold text-[var(--violet-600)]">WORLDLINE LITE</p>
      <h2 className="mt-1 text-lg font-semibold">看看另一种可能</h2>
      <Link href="/worldline" className="mt-2 inline-block text-sm font-semibold text-[var(--violet-600)]">进入世界线 →</Link>
    </section>
  );
}
