import { routePlanDraftSchema, type RoutePlanDraft } from "./schemas";
import type { PlanningContext } from "./types";

export async function requestRoutePlan(input: {
  pathId: string;
  context: PlanningContext;
}): Promise<RoutePlanDraft> {
  const response = await fetch("/api/ai/route-plan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("route_plan_failed");

  const parsed = routePlanDraftSchema.safeParse(
    typeof body === "object" && body !== null && "draft" in body
      ? body.draft
      : null,
  );
  if (!parsed.success) throw new Error("route_plan_invalid");
  return parsed.data;
}
