import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "./brand";

export function AuthShell({ title, description, children, alternate }: {
  title: string;
  description: string;
  children: ReactNode;
  alternate?: { href: string; label: string };
}) {
  return <div className="auth-shell">
    <header className="paper-header"><Brand />{alternate ? <Link href={alternate.href} className="ink-link">{alternate.label}</Link> : null}</header>
    <main className="auth-content">
      <h1>{title}</h1>
      <p className="auth-description">{description}</p>
      <div className="auth-fields">{children}</div>
    </main>
  </div>;
}
