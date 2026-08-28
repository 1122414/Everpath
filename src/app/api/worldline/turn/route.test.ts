import { beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";
import { commitWorldlineTurn, getWorldlineTurnContext } from "@/features/worldline/full-queries";
import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/features/worldline/full-queries", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/features/worldline/full-queries")>()), getWorldlineTurnContext: vi.fn(), commitWorldlineTurn: vi.fn() }));

const request = (body: unknown) => new Request("http://localhost/api/worldline/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const context = { branchId: "17500000-0000-4000-8000-000000000001", currentSequence: 0, rules: { society: "guild", technology: "low", supernatural: "systematic", resources: "scarce", mortality: "recoverable", education: "academy", prohibition: "契约需记录" }, mappings: [
  { sourceProfileItemId: "17600000-0000-4000-8000-000000000001", sourceStatement: "擅长拆解", sourceCategory: "skill", kind: "strength", worldAttribute: "结构理解", rationale: "真实技能映射", uncertainty: "low", status: "confirmed" },
  { sourceProfileItemId: "17600000-0000-4000-8000-000000000002", sourceStatement: "容易仓促", sourceCategory: "correction", kind: "limitation", worldAttribute: "高压仓促", rationale: "真实修正限制", uncertainty: "low", status: "confirmed" },
], state: { turn: 0, worldTime: "第 1 日", identity: "学院见习者", abilities: ["结构理解"], limitations: ["高压仓促"], relationships: [{ name: "引路人", status: "new" }], assets: ["符文册"], majorChoices: [] } };

describe("POST /api/worldline/turn", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-a" } } }) } } as never);
    vi.mocked(getWorldlineTurnContext).mockResolvedValue(context as never);
    vi.mocked(commitWorldlineTurn).mockResolvedValue({ eventId: "event-1" } as never);
  });

  it("authenticates and validates before reading private context", async () => {
    vi.mocked(createServerClient).mockResolvedValueOnce({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) } } as never);
    expect((await POST(request({ branchId: context.branchId, optionId: "study-magic", expectedSequence: 0 }))).status).toBe(401);
    expect((await POST(request({ branchId: "bad", optionId: "x", expectedSequence: -1 }))).status).toBe(400);
    expect(getWorldlineTurnContext).not.toHaveBeenCalled();
  });

  it("recomputes and commits the transition server-side", async () => {
    const response = await POST(request({ branchId: context.branchId, optionId: "study-magic", expectedSequence: 0 }));
    expect(response.status).toBe(200);
    expect(commitWorldlineTurn).toHaveBeenCalledWith(expect.objectContaining({ branchId: context.branchId, expectedSequence: 0, proposal: expect.objectContaining({ optionId: "study-magic" }) }));
  });

  it("returns bounded stale and missing errors", async () => {
    vi.mocked(getWorldlineTurnContext).mockResolvedValueOnce(null);
    expect((await POST(request({ branchId: context.branchId, optionId: "study-magic", expectedSequence: 0 }))).status).toBe(404);
    vi.mocked(commitWorldlineTurn).mockRejectedValueOnce(new Error("stale branch private sql"));
    expect((await POST(request({ branchId: context.branchId, optionId: "study-magic", expectedSequence: 0 }))).status).toBe(409);
  });
});
