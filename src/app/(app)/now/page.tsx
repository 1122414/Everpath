import { requireCompletedProfile } from "@/features/auth/queries";
import { ActivePaths } from "@/features/home/active-paths";
import { CurrentSelf } from "@/features/home/current-self";
import { getHomeSnapshot } from "@/features/home/queries";
import { RecentChanges } from "@/features/home/recent-changes";
import { WorldlinePreview } from "@/features/home/worldline-preview";

export default async function NowPage() {
  const profile = await requireCompletedProfile();
  const snapshot = await getHomeSnapshot(profile.id);

  return (
    <div className="grid gap-10">
      <CurrentSelf profile={snapshot.profile} />
      <ActivePaths paths={snapshot.activePaths} />
      <RecentChanges changes={snapshot.recentChanges} />
      <WorldlinePreview />
    </div>
  );
}
