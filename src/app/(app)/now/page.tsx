import { requireCompletedProfile } from "@/features/auth/queries";
import { ProfileSection } from "@/features/digital-self/profile-section";
import { getDigitalSelfProfile } from "@/features/digital-self/queries";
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
  }));

  return (
    <div className="grid gap-10">
      <CurrentSelf profile={snapshot.profile} />
      <ProfileSection items={digitalSelf.items} loadError={digitalSelf.loadError} />
      <ActivePaths paths={snapshot.activePaths} />
      <RecentChanges changes={snapshot.recentChanges} />
      <WorldlinePreview />
    </div>
  );
}
