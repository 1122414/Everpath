import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSensitiveContextAiProvider } from "@/features/ai";
import { getDigitalSelfQuestionContext, saveDigitalSelfAnswer } from "@/features/digital-self/queries";
import { createServerClient } from "@/lib/supabase/server";
import { POST } from "./route";
vi.mock("@/lib/supabase/server",()=>({createServerClient:vi.fn()}));
vi.mock("@/features/digital-self/queries",()=>({getDigitalSelfQuestionContext:vi.fn(),saveDigitalSelfAnswer:vi.fn()}));
vi.mock("@/features/ai",async(importOriginal)=>({...await importOriginal<typeof import("@/features/ai")>(),createSensitiveContextAiProvider:vi.fn()}));
const evidence=Array.from({length:17},(_,index)=>({type:"record" as const,id:`16100000-0000-4000-8000-${String(index+1).padStart(12,"0")}`,label:`记录 ${index}`,summary:`摘要 ${index}`,happenedAt:"2026-08-01T08:00:00Z",classification:"user_fact" as const}));
const answer={summary:"记录显示表达发生变化",observations:[{statement:"表达逐步改善",classification:"evidence_inference" as const,evidenceIndexes:[0,1],uncertainty:"meaningful" as const}],conflicts:[],insufficientEvidence:false,missingEvidence:null,diagnosticBoundary:null};
const request=(body:unknown)=>new Request("http://localhost/api/ai/digital-self-question",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
describe("POST /api/ai/digital-self-question",()=>{
  beforeEach(()=>{vi.clearAllMocks();vi.mocked(createServerClient).mockResolvedValue({auth:{getUser:vi.fn().mockResolvedValue({data:{user:{id:"user-1"}}})}} as never);vi.mocked(getDigitalSelfQuestionContext).mockResolvedValue(evidence);vi.mocked(saveDigitalSelfAnswer).mockResolvedValue("session-1");vi.mocked(createSensitiveContextAiProvider).mockReturnValue({status:"ready",provider:{answerDigitalSelfQuestion:vi.fn().mockResolvedValue(answer)} as never});});
  it("认证和严格问题校验先于上下文读取",async()=>{vi.mocked(createServerClient).mockResolvedValueOnce({auth:{getUser:vi.fn().mockResolvedValue({data:{user:null}})}} as never);expect((await POST(request({question:"我是怎么变化的？"}))).status).toBe(401);expect((await POST(request({question:"?",evidence:[]}))).status).toBe(400);expect(getDigitalSelfQuestionContext).not.toHaveBeenCalled();});
  it("最多传十六项证据并在验证引用后保存",async()=>{const response=await POST(request({question:"我的表达怎么变化？"}));expect(response.status).toBe(200);expect(saveDigitalSelfAnswer).toHaveBeenCalledWith({question:"我的表达怎么变化？",answer,evidence:evidence.slice(0,16)});});
  it("未授权敏感 Provider 在读取上下文前返回 503",async()=>{vi.mocked(createSensitiveContextAiProvider).mockReturnValue({status:"unavailable",reason:"sensitive_context_disabled"});expect((await POST(request({question:"我是怎么变化的？"}))).status).toBe(503);expect(getDigitalSelfQuestionContext).not.toHaveBeenCalled();});
});
