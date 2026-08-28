import {
  nextActionsResultSchema,
  routePlanDraftSchema,
  safeResourceRecommendationsSchema,
  type NextActionsResult,
  type RoutePlanDraft,
  type SafeResourceRecommendation,
} from "./schemas";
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

export async function requestNextActions(input: {
  pathId: string;
  availableMinutes: number;
}): Promise<NextActionsResult> {
  const response = await fetch("/api/ai/next-actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("next_actions_failed");

  const parsed = nextActionsResultSchema.safeParse(
    typeof body === "object" && body !== null && "result" in body
      ? body.result
      : null,
  );
  if (!parsed.success) throw new Error("next_actions_invalid");
  return parsed.data;
}

export async function requestResources(input: {
  pathId: string;
}): Promise<SafeResourceRecommendation[]> {
  const response = await fetch("/api/companion/resources", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("resource_recommendation_failed");

  const parsed = safeResourceRecommendationsSchema.safeParse(
    typeof body === "object" && body !== null && "resources" in body
      ? body.resources
      : null,
  );
  if (!parsed.success) throw new Error("resource_recommendation_invalid");
  return parsed.data;
}
