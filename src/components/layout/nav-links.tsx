"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { href: "/now", label: "此刻" },
  { href: "/paths", label: "路径" },
  { href: "/life", label: "人生" },
  { href: "/worldline", label: "世界线" },
];

export function NavLinks() {
  const pathname = usePathname();
  return <nav aria-label="主导航" className="paper-nav">
    {navigation.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>{label}</Link>)}
  </nav>;
}
