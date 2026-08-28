import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { requireCompletedProfile } from "@/features/auth/queries";

const navigation = [
  { href: "/now", label: "此刻" },
  { href: "/paths", label: "路径" },
  { href: "/life", label: "人生" },
  { href: "/worldline", label: "世界线" },
];

export default async function AppLayout({ children }: { children: ReactNode }) {
  const profile = await requireCompletedProfile();

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg-page)_92%,transparent)] backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-5 px-4 sm:px-6">
          <Link
            href="/now"
            className="mr-auto font-semibold tracking-[0.12em] text-[var(--brand-primary)]"
          >
            EVERPATH
          </Link>
          <nav aria-label="主导航" className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[var(--radius-control)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--text-primary)]"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              className="min-h-10 rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-3 text-sm font-semibold text-white"
              disabled
              title="全局记录将在 Phase 1 后续部分启用"
            >
              + 记录
            </button>
          </nav>
          <span
            className="grid size-9 place-items-center rounded-full bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand-primary)]"
            aria-label={`当前用户：${profile.nickname}`}
          >
            {profile.nickname.slice(0, 1)}
          </span>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              退出
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
    </div>
  );
}
