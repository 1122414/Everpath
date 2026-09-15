import { requireCompletedProfile } from "@/features/auth/queries";
import { DigitalSelf } from "@/features/digital-self/digital-self";
import { getBeliefHistory, getDigitalSelfProfile, getLifeRelations } from "@/features/digital-self/queries";
import { ActivePaths } from "@/features/home/active-paths";
import { CurrentSelf } from "@/features/home/current-self";
import { getHomeSnapshot } from "@/features/home/queries";
import { RecentChanges } from "@/features/home/recent-changes";
import { WorldlinePreview } from "@/features/home/worldline-preview";
import { CurrentPath } from "@/features/home/current-path";
import { getPathForCurrentUser } from "@/features/paths/queries";

export default async function NowPage() {
  const profile = await requireCompletedProfile();
  const snapshot = await getHomeSnapshot(profile.id);
  const focusedPath = snapshot.activePaths[0]
    ? await getPathForCurrentUser(snapshot.activePaths[0].id)
    : null;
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
    <div className="now-page">
      <div className="now-focus-layout">
        <CurrentPath path={focusedPath} />
        <ActivePaths paths={snapshot.activePaths.slice(1, 4)} hasFocusedPath={Boolean(focusedPath)} />
      </div>
      <div className="now-footer">
        <p>最近足迹 · {snapshot.recentChanges[0] ? (snapshot.recentChanges[0].kind === "record" ? snapshot.recentChanges[0].content : snapshot.recentChanges[0].reason) : "还没有记录，去创造你的第一段吧。"}</p>
        <a href="#my-archive" className="ink-link">查看档案 ↗</a>
      </div>
      <details className="paper-disclosure">
        <summary>我的档案与最近变化</summary>
        <div id="my-archive" className="archive-content">
          <CurrentSelf profile={snapshot.profile} />
          <DigitalSelf profile={digitalSelf} beliefs={beliefs} lifeRelations={lifeRelations} />
          <RecentChanges changes={snapshot.recentChanges} />
          <WorldlinePreview />
        </div>
      </details>
    </div>
  );
}
