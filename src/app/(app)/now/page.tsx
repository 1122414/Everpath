import { requireCompletedProfile } from "@/features/auth/queries";
import { DigitalSelf } from "@/features/digital-self/digital-self";
import { getBeliefHistory, getDigitalSelfProfile, getLifeRelations } from "@/features/digital-self/queries";
import { ActivePaths } from "@/features/home/active-paths";
import { CurrentSelf } from "@/features/home/current-self";
import { getHomeSnapshot } from "@/features/home/queries";
import { RecentChanges } from "@/features/home/recent-changes";
import { WorldlinePreview } from "@/features/home/worldline-preview";

export default async function NowPage() {
  const profile = await requireCompletedProfile();
  const snapshot = await getHomeSnapshot(profile.id);
  const digitalSelf = await getDigitalSelfProfile(profile.id).catch(() => ({
    items: [],
    loadError: true,
    snapshots: [],
    historyLoadError: true,
  }));
  const beliefs = await getBeliefHistory(profile.id).catch(() => ({
    topics: [],
    suggestions: [],
    beliefRecords: [],
    loadError: true,
  }));
  const lifeRelations = await getLifeRelations().then((relations) => ({ relations, loadError: false })).catch(() => ({ relations: [], loadError: true }));

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      <div className="grid gap-4 lg:col-span-4">
        <CurrentSelf profile={snapshot.profile} />
        <ActivePaths paths={snapshot.activePaths} />
        <RecentChanges changes={snapshot.recentChanges} />
        <WorldlinePreview />
      </div>
      <div className="min-w-0 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-8">
        <DigitalSelf profile={digitalSelf} beliefs={beliefs} lifeRelations={lifeRelations} />
      </div>
    </div>
  );
}
