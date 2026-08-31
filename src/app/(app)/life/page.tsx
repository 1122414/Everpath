import { listLifeEvents } from "@/features/life/queries";
import { Timeline } from "@/features/life/timeline";
import { LIFE_FILTERS, type LifeEvent, type LifeFilter } from "@/features/life/types";
import { YearChapter } from "@/features/life/year-chapter";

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
    <div className="grid gap-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">人生时间轴</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">按真实发生日期回看重要变化。</p>
      </div>
      <div className="grid min-h-0 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-8">
        <Timeline events={events} activeFilter={activeFilter} error={error} />
        </div>
        <div className="lg:col-span-4">
          <YearChapter events={events} />
        </div>
      </div>
    </div>
  );
}
