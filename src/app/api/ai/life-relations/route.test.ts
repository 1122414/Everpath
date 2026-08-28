import { beforeEach, describe, expect, it, vi } from "vitest";

import { createSensitiveContextAiProvider } from "@/features/ai";
import { getLifeRelationContext, saveLifeRelationCandidates } from "@/features/digital-self/queries";
import { createServerClient } from "@/lib/supabase/server";

import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/features/digital-self/queries", () => ({ getLifeRelationContext: vi.fn(), saveLifeRelationCandidates: vi.fn() }));
vi.mock("@/features/ai", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/features/ai")>()), createSensitiveContextAiProvider: vi.fn() }));

const nodes = Array.from({ length: 13 }, (_, index) => ({
  type: index === 0 ? "record" as const : index === 1 ? "belief_version" as const : "path" as const,
  id: `15300000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  label: `节点 ${index + 1}`,
  summary: `节点摘要 ${index + 1}`,
  happenedAt: "2026-07-01T08:00:00Z",
}));
const result = { candidates: [{ fromNodeIndex: 0, toNodeIndex: 1, relationType: "supported" as const, statement: "记录支持了信念版本", evidenceNodeIndexes: [0] }] };

function request(body: unknown) { return new Request("http://localhost/api/ai/life-relations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }

describe("POST /api/ai/life-relations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }) } } as never);
    vi.mocked(getLifeRelationContext).mockResolvedValue(nodes);
    vi.mocked(saveLifeRelationCandidates).mockResolvedValue(["relation-1"]);
    vi.mocked(createSensitiveContextAiProvider).mockReturnValue({ status: "ready", provider: { generateLifeRelationCandidates: vi.fn().mockResolvedValue(result) } as never });
  });

  it("认证与严格空请求先于私人上下文读取", async () => {
    vi.mocked(createServerClient).mockResolvedValueOnce({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) } } as never);
    expect((await POST(request({}))).status).toBe(401);
    expect((await POST(request({ nodes: [] }))).status).toBe(400);
    expect(getLifeRelationContext).not.toHaveBeenCalled();
  });

  it("最多传十二个所有权节点并在验证索引后原子保存", async () => {
    const response = await POST(request({}));
    expect(response.status).toBe(200);
    expect(saveLifeRelationCandidates).toHaveBeenCalledWith({ candidates: result.candidates, nodes: nodes.slice(0, 12) });
  });

  it("真实敏感 Provider 未授权时在读取上下文前返回 503", async () => {
    vi.mocked(createSensitiveContextAiProvider).mockReturnValue({ status: "unavailable", reason: "sensitive_context_disabled" });
    const response = await POST(request({}));
    expect(response.status).toBe(503);
    expect(getLifeRelationContext).not.toHaveBeenCalled();
  });
});
