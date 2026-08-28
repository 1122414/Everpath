import { profileCandidatesResultSchema } from "./schemas";

export async function requestProfileCandidates() {
  const response = await fetch("/api/ai/profile-candidates", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || typeof body !== "object" || body === null) {
    throw new Error("profile_candidates_failed");
  }
  const result = profileCandidatesResultSchema.safeParse(
    "result" in body ? body.result : null,
  );
  const createdIds = "createdIds" in body ? body.createdIds : null;
  if (
    !result.success
    || !Array.isArray(createdIds)
    || createdIds.some((id) => typeof id !== "string")
  ) {
    throw new Error("profile_candidates_invalid");
  }
  return { candidates: result.data.candidates, createdIds };
}
