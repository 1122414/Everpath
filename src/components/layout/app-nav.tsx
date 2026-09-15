import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import type { Path } from "@/features/paths/types";
import { RecordComposer } from "@/features/records/record-composer";
import type { LifeRecord } from "@/features/records/types";
import { Brand } from "./brand";
import { NavLinks } from "./nav-links";

export function AppNav({ profileName, paths, recentRecords }: {
  profileName: string;
  paths: Array<Pick<Path, "id" | "title">>;
  recentRecords: LifeRecord[];
}) {
  return <header className="app-header paper-header">
    <Brand href="/now" />
    <NavLinks />
    <div className="paper-header-actions">
      <div className="hidden md:block"><RecordComposer presentation="dialog" paths={paths} recentRecords={recentRecords} /></div>
      <div className="md:hidden"><RecordComposer presentation="drawer" paths={paths} recentRecords={recentRecords} /></div>
      <details className="account-menu">
        <summary aria-label={`当前用户：${profileName}`}><span>{profileName.slice(0, 1)}</span></summary>
        <div className="account-menu-content">
          <p>{profileName}</p>
          <Link href="/now#my-archive">查看档案</Link>
          <Link href="/platform">万径平台</Link>
          <form action={signOut}><Button type="submit" variant="ghost" size="sm">退出</Button></form>
        </div>
      </details>
    </div>
  </header>;
}
