import { requireCompletedProfile } from "@/features/auth/queries";
import { BeliefHistory } from "@/features/digital-self/belief-history";
import { LifeRelations } from "@/features/digital-self/life-relations";
import { ProfileHistory } from "@/features/digital-self/profile-history";
import { ProfileSection } from "@/features/digital-self/profile-section";
import { QuestionPanel } from "@/features/digital-self/question-panel";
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
      <ProfileSection items={digitalSelf.items} loadError={digitalSelf.loadError} />
      <ProfileHistory
        snapshots={digitalSelf.snapshots}
        loadError={digitalSelf.historyLoadError}
      />
      <BeliefHistory
        topics={beliefs.topics}
        suggestions={beliefs.suggestions}
        beliefRecords={beliefs.beliefRecords}
        loadError={beliefs.loadError}
      />
      <LifeRelations relations={lifeRelations.relations} loadError={lifeRelations.loadError} />
      <QuestionPanel />
      <ActivePaths paths={snapshot.activePaths} />
      <RecentChanges changes={snapshot.recentChanges} />
      <WorldlinePreview />
    </div>
  );
}
