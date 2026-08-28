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
    <div className="grid gap-10">
      <CurrentSelf profile={snapshot.profile} />
      <DigitalSelf profile={digitalSelf} beliefs={beliefs} lifeRelations={lifeRelations} />
      <ActivePaths paths={snapshot.activePaths} />
      <RecentChanges changes={snapshot.recentChanges} />
      <WorldlinePreview />
    </div>
  );
}
