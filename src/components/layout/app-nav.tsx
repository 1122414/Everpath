import Link from "next/link";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import type { Path } from "@/features/paths/types";
import { RecordComposer } from "@/features/records/record-composer";
import type { LifeRecord } from "@/features/records/types";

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
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-[var(--radius-control)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--text-primary)]">
              {item.label}
            </Link>
          ))}
          <RecordComposer presentation="dialog" paths={paths} recentRecords={recentRecords} />
        </nav>
        <div className="md:hidden">
          <RecordComposer presentation="drawer" paths={paths} recentRecords={recentRecords} />
        </div>
        <span className="grid size-9 place-items-center rounded-full bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand-primary)]" aria-label={`当前用户：${profileName}`}>
          {profileName.slice(0, 1)}
        </span>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">退出</Button>
        </form>
      </div>
      <nav
        aria-label="移动主导航"
        className="grid grid-cols-5 border-t border-[var(--border)] px-2 md:hidden"
      >
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-11 items-center justify-center rounded-[var(--radius-control)] px-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
