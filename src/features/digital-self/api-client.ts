import { profileCandidatesResultSchema } from "./schemas";
import { lifeRelationCandidatesSchema } from "./relation-schema";
import { digitalSelfAnswerSchema, digitalSelfQuestionEvidenceSchema } from "./question-schema";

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

export async function requestLifeRelationCandidates() {
  const response = await fetch("/api/ai/life-relations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || typeof body !== "object" || body === null) throw new Error("life_relations_failed");
  const result = lifeRelationCandidatesSchema.safeParse("result" in body ? body.result : null);
  const createdIds = "createdIds" in body ? body.createdIds : null;
  if (!result.success || !Array.isArray(createdIds) || createdIds.some((id) => typeof id !== "string")) throw new Error("life_relations_invalid");
  return { candidates: result.data.candidates, createdIds };
}

export async function requestDigitalSelfAnswer(question:string){
  const response=await fetch("/api/ai/digital-self-question",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({question})});
  const body:unknown=await response.json().catch(()=>null);
  if(!response.ok||typeof body!=="object"||body===null)throw new Error("digital_self_answer_failed");
  const answer=digitalSelfAnswerSchema.safeParse("answer" in body?body.answer:null);
  const evidence="evidence" in body?body.evidence:null;
  const sessionId="sessionId" in body?body.sessionId:null;
  const parsedEvidence=Array.isArray(evidence)?evidence.map((item)=>digitalSelfQuestionEvidenceSchema.safeParse(item)):[];
  if(!answer.success||typeof sessionId!=="string"||!Array.isArray(evidence)||parsedEvidence.some((item)=>!item.success))throw new Error("digital_self_answer_invalid");
  return {sessionId,answer:answer.data,evidence:parsedEvidence.map((item)=>item.success?item.data:neverValue())};
}
function neverValue():never{throw new Error("unreachable");}
