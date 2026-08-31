import { requireCompletedProfile } from "@/features/auth/queries";
import { getWorldlineWorkspace } from "@/features/worldline/full-queries";
import { getLatestWorldlineSession } from "@/features/worldline/queries";
import { WorldlineWorkspace } from "@/features/worldline/worldline-workspace";

export default async function WorldlinePage() {
  const profile = await requireCompletedProfile();
  const [workspace, latestSession] = await Promise.all([
    getWorldlineWorkspace(profile.id),
    getLatestWorldlineSession().catch(() => null),
  ]);

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">世界线</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">真实档案进入另一组规则；虚构经历不写回现实。</p>
      </header>
      <WorldlineWorkspace data={workspace} liteSession={latestSession} />
    </div>
  );
}
