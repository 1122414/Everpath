import { BookMarked, Compass, Footprints, Sparkles } from "lucide-react";

const capabilities = [
  { title: "Path", description: "给想走的路一个名字，按自己的节奏，一境一境向前。", icon: Footprints },
  { title: "人生记录", description: "留住足迹、节点、信念与修正，连接到正在走的路。", icon: BookMarked },
  { title: "此刻的我", description: "回看最近的变化，看见此刻的位置。", icon: Compass },
  { title: "Worldline Lite", description: "带着有限的真实档案，探索不会改写现实的虚构可能。", icon: Sparkles },
];

export function LandingSections() {
  return <div className="grid gap-10 py-8">
    <section data-testid="landing-real-life" className="max-w-3xl">
      <h2 className="text-2xl font-semibold">人生不是一张等待清空的任务清单</h2>
      <p className="mt-3 text-[var(--text-secondary)]">Todo 关心下一件要完成什么，普通日记保存一天发生了什么。万径把变化连回你正在走的路，留下自己的来路与去向。</p>
    </section>
    <section id="capabilities" className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
      {capabilities.map(({ title, description, icon: Icon }) => <article key={title} className="flex items-start gap-4">
        <Icon aria-hidden="true" className="mt-1 size-6 shrink-0 text-[var(--brand-primary)]" />
        <div><h3 className="text-2xl font-semibold">{title}</h3><p className="mt-2 text-[var(--text-secondary)]">{description}</p></div>
      </article>)}
    </section>
    <section data-testid="landing-worldline" className="text-sm text-[var(--text-secondary)]">真实人生之后，再看另一种可能。世界线会明确区分现实依据与虚构叙事。</section>
  </div>;
}
