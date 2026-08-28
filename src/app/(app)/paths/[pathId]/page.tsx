import { notFound } from "next/navigation";

import { PathDetail } from "@/features/paths/path-detail";
import { getPathDetailForCurrentUser } from "@/features/paths/queries";

export default async function PathDetailPage({
  params,
}: {
  params: Promise<{ pathId: string }>;
}) {
  const { pathId } = await params;
  const detail = await getPathDetailForCurrentUser(pathId);
  if (!detail) notFound();

  return <PathDetail {...detail} />;
}
