import Link from "next/link";
import { LandingHeader } from "@/components/marketing/landing-header";
import { LandingSections } from "@/components/marketing/landing-sections";
import { LifePathVisual } from "@/components/marketing/life-path-visual";

export default function Home() {
  return <div className="min-h-screen">
    <LandingHeader />
    <main className="app-content">
      <section className="landing-hero">
        <div>
          <h1 className="max-w-[8.5em] text-4xl font-semibold leading-[1.5] sm:text-5xl">记录你走过的路，也找到下一条路。</h1>
          <p className="mt-6 text-2xl text-[var(--text-secondary)]">一点记录，一步向前。</p>
          <Link href="/signup" className="watercolor-button mt-9 inline-flex min-h-14 items-center justify-center bg-[var(--brand-primary)] px-8 text-xl text-white hover:bg-[var(--brand-hover)]">开始我的万径 <span aria-hidden="true" className="ml-5">→</span></Link>
        </div>
        <LifePathVisual />
      </section>
      <details className="paper-disclosure"><summary>了解万径如何工作</summary><LandingSections /></details>
    </main>
    <footer className="app-content flex flex-wrap justify-between gap-3 py-5 text-sm text-[var(--text-secondary)]"><p>万径 Everpath</p><p>走向更大的自己。</p></footer>
  </div>;
}
