import { BookOpen, Check, Circle, Footprints, Map } from "lucide-react";

const stages = [
  { title: "找到自己的主题", status: "已走过", icon: Check },
  { title: "稳定实践", status: "当前阶段", icon: Footprints },
  { title: "独立完成作品", status: "下一境", icon: Circle },
];

export function LifePathVisual() {
  return (
    <div
      aria-label="Everpath 产品界面示例"
      className="relative mx-auto w-full max-w-2xl rounded-[1.25rem] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-card)] sm:p-5"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-2 pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-[var(--brand-primary)]">
          <Map aria-hidden="true" className="size-4" />
          EVERPATH · 此刻
        </div>
        <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-xs text-[var(--brand-primary)]">
          行路人
        </span>
      </div>

      <div className="grid gap-3 pt-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(11rem,0.8fr)]">
        <section className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface-soft)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[var(--brand-primary)]">创作径 · Active</p>
              <h2 className="mt-1 font-serif text-xl font-semibold">持续写作之径</h2>
            </div>
            <BookOpen aria-hidden="true" className="size-5 text-[var(--brand-primary)]" />
          </div>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            完成并公开一组真正属于自己的短篇作品。
          </p>
          <ol className="mt-5 grid gap-1">
            {stages.map(({ icon: Icon, status, title }, index) => (
              <li key={title} className="grid grid-cols-[1.75rem_1fr] gap-2">
                <div className="flex flex-col items-center">
                  <span
                    className={`grid size-7 place-items-center rounded-full border ${
                      status === "当前阶段"
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                        : status === "已走过"
                          ? "border-[var(--green-500)] bg-[var(--brand-soft)] text-[var(--brand-primary)]"
                          : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-3.5" />
                  </span>
                  {index < stages.length - 1 ? (
                    <span aria-hidden="true" className="h-7 w-px bg-[var(--border-strong)]" />
                  ) : null}
                </div>
                <div className="pb-3">
                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">{status}</p>
                  <p className="text-sm font-semibold">{title}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-1 flex flex-col gap-1 rounded-[var(--radius-control)] bg-[var(--brand-soft)] px-3 py-2 text-xs text-[var(--brand-primary)] sm:flex-row sm:justify-between">
            <span>当前阶段：稳定实践</span>
            <span>下一境：独立完成作品</span>
          </div>
        </section>

        <aside className="grid content-start gap-3">
          <section className="rounded-[var(--radius-card)] border border-[var(--border)] p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">此刻的我</p>
            <p className="mt-2 text-sm font-semibold">正在成为一名稳定创作的人</p>
          </section>
          <section className="rounded-[var(--radius-card)] border border-[var(--border)] p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">最近留下</p>
            <div className="mt-3 border-l-2 border-[var(--gold-500)] pl-3">
              <p className="text-xs text-[var(--gold-600)]">一个人生节点</p>
              <p className="mt-1 text-sm">第一次公开自己的作品</p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
