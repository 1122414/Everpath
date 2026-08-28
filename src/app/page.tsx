import Link from "next/link";

import { LandingHeader } from "@/components/marketing/landing-header";
import { LandingSections } from "@/components/marketing/landing-sections";
import { LifePathVisual } from "@/components/marketing/life-path-visual";

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-page)] text-[var(--text-primary)]">
      <LandingHeader />
      <main>
        <section className="px-4 py-16 sm:px-6 sm:py-24 lg:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold tracking-[0.12em] text-[var(--brand-primary)]">
                万径 Everpath
              </p>
              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.15] tracking-tight sm:text-6xl">
                记录你走过的路，也找到下一条路。
              </h1>
              <p className="mt-6 text-lg leading-8 text-[var(--text-secondary)]">
                把目标组织成 Path，把变化留进人生档案。你决定何时进境，也能从走过的路看见此刻的自己。
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/signup" className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-6 font-semibold text-white shadow-[var(--shadow-control)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2">
                  开始我的万径
                </Link>
                <Link href="#capabilities" className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2">
                  看看如何记录
                </Link>
              </div>
              <p className="mt-4 text-sm text-[var(--text-secondary)]">五分钟内建立第一条 Path · 数据默认私有</p>
            </div>
            <LifePathVisual />
          </div>
        </section>
        <LandingSections />
      </main>
      <footer className="border-t border-[var(--border)] px-4 py-8 text-sm text-[var(--text-secondary)] sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-[var(--text-primary)]">万径 Everpath</p>
          <p>记录真实变化，保留人生的来路与去向。</p>
        </div>
      </footer>
    </div>
  );
}
