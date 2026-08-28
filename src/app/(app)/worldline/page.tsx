import { getLatestWorldlineSession } from "@/features/worldline/queries";
import { WorldSelector } from "@/features/worldline/world-selector";

export default async function WorldlinePage() {
  const latestSession = await getLatestWorldlineSession();

  return (
    <div className="mx-auto grid max-w-4xl gap-8">
      <header>
        <p className="text-sm font-semibold text-[var(--violet-600)]">Worldline Lite</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">换一个世界，看见另一种可能</h1>
        <p className="mt-3 max-w-2xl leading-7 text-[var(--text-secondary)]">
          选择一个预设世界，以有限的真实档案生成一次短推演。现实依据与虚构内容会始终分开。
        </p>
      </header>
      <WorldSelector initialSession={latestSession} />
    </div>
  );
}
