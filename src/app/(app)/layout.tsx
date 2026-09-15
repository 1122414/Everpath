import type { ReactNode } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { requireCompletedProfile } from "@/features/auth/queries";
import { listPathsForCurrentUser } from "@/features/paths/queries";
import { listRecentRecordsForCurrentUser } from "@/features/records/queries";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [profile, paths, recentRecords] = await Promise.all([
    requireCompletedProfile(),
    listPathsForCurrentUser(),
    listRecentRecordsForCurrentUser(),
  ]);

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <AppNav
        profileName={profile.nickname}
        paths={paths.map(({ id, title }) => ({ id, title }))}
        recentRecords={recentRecords}
      />
      <main className="app-content">{children}</main>
    </div>
  );
}
