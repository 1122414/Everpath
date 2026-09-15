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
    <div className="paper-workspace mx-auto grid max-w-6xl gap-8">
      <header>
        <p className="text-sm font-semibold text-[var(--violet-600)]">Worldline · 异世</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">真实的我，进入另一组规则</h1>
        <p className="mt-3 max-w-2xl leading-7 text-[var(--text-secondary)]">
          固定一个真实 Profile 版本，审核优势与限制映射，再持续推进、分支和比较。虚构经历不会写回真实人生档案。
        </p>
      </header>
      <WorldlineWorkspace data={workspace} liteSession={latestSession} />
    </div>
  );
}
