import Link from "next/link";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg-page)_94%,transparent)] backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="mr-auto font-semibold tracking-[0.08em] text-[var(--brand-primary)] focus-visible:rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          万径 Everpath
        </Link>
        <nav aria-label="公开页面导航" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="#capabilities"
            className="hidden rounded-[var(--radius-control)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:inline-flex"
          >
            产品能力
          </Link>
          <Link
            href="/login"
            className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            登录
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-3 text-sm font-semibold text-white shadow-[var(--shadow-control)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 sm:px-4"
          >
            开始我的万径
          </Link>
        </nav>
      </div>
    </header>
  );
}
