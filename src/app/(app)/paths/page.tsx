import Link from "next/link";

import { PathList } from "@/features/paths/path-list";
import { listPathsForCurrentUser } from "@/features/paths/queries";

export default async function PathsPage() {
  const paths = await listPathsForCurrentUser();

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--brand-primary)]">我的路径</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">我正在走什么路？</h1>
        </div>
        <Link
          href="/paths/new"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-5 text-sm font-semibold text-white"
        >
          新建 Path
        </Link>
      </div>
      <PathList paths={paths} />
    </>
  );
}
