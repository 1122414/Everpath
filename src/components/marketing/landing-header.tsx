import Link from "next/link";
import { Brand } from "@/components/layout/brand";

export function LandingHeader() {
  return <header className="paper-header">
    <Brand />
    <nav aria-label="公开页面导航" className="ml-auto flex items-center gap-5">
      <Link href="/login" className="ink-link">登录</Link>
      <span aria-hidden="true" className="text-[var(--border-strong)]">|</span>
      <Link href="/signup" className="ink-link">注册</Link>
    </nav>
  </header>;
}
