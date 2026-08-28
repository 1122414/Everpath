import {
  Archive,
  BookMarked,
  Compass,
  Footprints,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

const capabilities = [
  {
    title: "Path",
    description: "把长期目标组织成有名字、有阶段、有进境理由的真实成长路径。",
    icon: Footprints,
    accent: "text-[var(--brand-primary)] bg-[var(--brand-soft)]",
  },
  {
    title: "人生记录",
    description: "留下足迹、节点、信念、修正与成就，并选择它们属于哪些 Path。",
    icon: BookMarked,
    accent: "text-[var(--gold-600)] bg-[var(--gold-100)]",
  },
  {
    title: "此刻的我",
    description: "从正在走的路和最近变化理解现在，不把人生压缩成生产力指标。",
    icon: Compass,
    accent: "text-[var(--blue-500)] bg-[var(--blue-100)]",
  },
  {
    title: "Worldline Lite",
    description: "引用有限的真实档案，在预设世界中完成一次明确标注的短篇推演。",
    icon: Sparkles,
    accent: "text-[var(--violet-600)] bg-[var(--violet-100)]",
  },
];

export function LandingSections() {
  return (
    <>
      <section
        data-testid="landing-real-life"
        className="border-y border-[var(--border)] bg-[var(--bg-surface)] px-4 py-20 sm:px-6 sm:py-24"
      >
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold text-[var(--brand-primary)]">一份会生长的人生档案</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
              人生不是一张等待清空的任务清单
            </h2>
            <p className="mt-5 max-w-xl leading-8 text-[var(--text-secondary)]">
              Todo 关心下一件要完成什么，普通日记保存一天发生了什么。Everpath 把变化连回你正在走的路，让节点、认识与修正逐渐形成可回看的个人档案。
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["留下", "一次真实变化", "2026 · 08"],
              ["连回", "正在走的 Path", "创作径"],
              ["看见", "此刻的位置", "稳定实践"],
            ].map(([verb, title, meta]) => (
              <article key={verb} className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface-soft)] p-5">
                <Archive aria-hidden="true" className="size-5 text-[var(--brand-primary)]" />
                <p className="mt-5 text-xs font-semibold text-[var(--text-secondary)]">{verb}</p>
                <p className="mt-1 font-semibold">{title}</p>
                <p className="mt-4 text-xs text-[var(--text-muted)]">{meta}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="capabilities" className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[var(--brand-primary)]">四个彼此相连的入口</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">从一条路，长成自己的档案</h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {capabilities.map(({ accent, description, icon: Icon, title }) => (
              <article key={title} className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-control)]">
                <span className={`grid size-10 place-items-center rounded-[var(--radius-control)] ${accent}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-2 leading-7 text-[var(--text-secondary)]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section data-testid="landing-worldline" className="px-4 pb-20 sm:px-6 sm:pb-24">
        <div className="mx-auto grid max-w-6xl gap-8 rounded-[1.25rem] border border-[var(--violet-200)] bg-[var(--violet-100)] p-6 sm:p-10 lg:grid-cols-[1fr_0.8fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold text-[var(--violet-600)]">Worldline Lite</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold">真实人生之后，再看另一种可能</h2>
            <p className="mt-4 max-w-2xl leading-8 text-[var(--text-secondary)]">
              选择魔法文明、赛博都市或中世纪。系统只引用有限的真实档案，并把现实依据与虚构短推演分开呈现。
            </p>
          </div>
          <div className="rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--bg-surface)] p-5">
            <p className="text-xs font-semibold text-[var(--violet-600)]">这个世界中的你</p>
            <p className="mt-2 text-xl font-semibold">星图档案师</p>
            <div className="mt-4 border-l-2 border-[var(--violet-600)] pl-3 text-sm leading-6 text-[var(--text-secondary)]">
              参考现实中的持续写作之径，完成一次不会改写真实档案的短推演。
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--brand-primary)] px-4 py-16 text-white sm:px-6 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-3xl font-semibold">从第一条真实的路开始</h2>
            <p className="mt-3 text-green-50">不需要完整计划。写下你想抵达的地方，再决定第一境。</p>
          </div>
          <Link href="/signup" className="inline-flex min-h-12 items-center rounded-[var(--radius-control)] bg-white px-6 font-semibold text-[var(--brand-primary)] shadow-[var(--shadow-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]">
            开始我的万径
          </Link>
        </div>
      </section>
    </>
  );
}
