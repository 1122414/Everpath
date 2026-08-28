import { notFound } from "next/navigation";

import { PathDetail } from "@/features/paths/path-detail";
import { getPathDetailForCurrentUser } from "@/features/paths/queries";
import { getCompanionHistoryForCurrentUser } from "@/features/companion/queries";

export default async function PathDetailPage({
  params,
}: {
  params: Promise<{ pathId: string }>;
}) {
  const { pathId } = await params;
  const [detail, companionHistory] = await Promise.all([
    getPathDetailForCurrentUser(pathId),
    getCompanionHistoryForCurrentUser(pathId),
  ]);
  if (!detail) notFound();

  return <PathDetail {...detail} {...companionHistory} />;
}
