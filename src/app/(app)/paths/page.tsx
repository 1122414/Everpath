import { PathList } from "@/features/paths/path-list";
import { listPathsForCurrentUser } from "@/features/paths/queries";

export default async function PathsPage() {
  const paths = await listPathsForCurrentUser();

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">我的路径</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">只看当前状态，决定下一步。</p>
      </div>
      <PathList paths={paths} />
    </div>
  );
}
