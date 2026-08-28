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
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
    </div>
  );
}
