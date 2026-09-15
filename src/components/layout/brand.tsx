import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return <Link href={href} className="everpath-brand" aria-label="万径 Everpath"><span>万径</span> <i>Everpath</i></Link>;
}
