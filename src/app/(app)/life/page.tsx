import { listLifeEvents } from "@/features/life/queries";
import { Timeline } from "@/features/life/timeline";
import { LIFE_FILTERS, type LifeEvent, type LifeFilter } from "@/features/life/types";

export default async function LifePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const activeFilter: LifeFilter = LIFE_FILTERS.includes(type as LifeFilter)
    ? (type as LifeFilter)
    : "all";
  let events: LifeEvent[] = [];
  let error: string | undefined;
  try {
    events = await listLifeEvents({ type: activeFilter });
  } catch {
    error = "读取时间轴失败，请稍后重试。";
  }

  return (
    <div className="paper-workspace mx-auto max-w-4xl">
      <p className="text-sm font-semibold text-[var(--brand-primary)]">人生档案</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">我走过的时间</h1>
      <p className="mt-3 leading-7 text-[var(--text-secondary)]">按真实发生日期回看节点、进境与认识变化。</p>
      <div className="mt-8">
        <Timeline events={events} activeFilter={activeFilter} error={error} />
      </div>
    </div>
  );
}
