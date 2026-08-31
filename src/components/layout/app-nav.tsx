import Link from "next/link";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import type { Path } from "@/features/paths/types";
import { RecordComposer } from "@/features/records/record-composer";
import type { LifeRecord } from "@/features/records/types";

import { AppNavLinks } from "./app-nav-links";
import { SettingsLink } from "./settings-link";

const navigation = [
  { href: "/now", label: "此刻" },
  { href: "/paths", label: "路径" },
  { href: "/life", label: "人生" },
  { href: "/worldline", label: "世界线" },
  { href: "/platform", label: "万径" },
];

export function AppNav({
  profileName,
  paths,
  recentRecords,
}: {
  profileName: string;
  paths: Array<Pick<Path, "id" | "title">>;
  recentRecords: LifeRecord[];
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg-page)_92%,transparent)] backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/now" className="mr-auto font-semibold tracking-[0.12em] text-[var(--brand-primary)]">
          EVERPATH
        </Link>
        <nav aria-label="主导航" className="hidden items-center gap-1 md:flex">
          <AppNavLinks items={navigation} />
          <RecordComposer presentation="dialog" paths={paths} recentRecords={recentRecords} />
        </nav>
        <div className="md:hidden">
          <RecordComposer presentation="drawer" paths={paths} recentRecords={recentRecords} />
        </div>
        <SettingsLink />
        <span className="hidden size-9 place-items-center rounded-full bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand-primary)] sm:grid" aria-label={`当前用户：${profileName}`}>
          {profileName.slice(0, 1)}
        </span>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm" className="whitespace-nowrap">退出</Button>
        </form>
      </div>
      <nav
        aria-label="移动主导航"
        className="grid grid-cols-5 border-t border-[var(--border)] px-2 md:hidden"
      >
        <AppNavLinks items={navigation} mobile />
      </nav>
    </header>
  );
}
