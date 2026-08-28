import { beforeEach, describe, expect, it, vi } from "vitest";

import { getPathDetailForCurrentUser } from "@/features/paths/queries";
import { createServerClient } from "@/lib/supabase/server";

import { createAdjustmentProposal } from "./actions";

vi.mock("@/features/paths/queries", () => ({ getPathDetailForCurrentUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const pathId = "e1000000-0000-4000-8000-000000000001";
const path = {
  id: pathId, title: "吉他之径", type: "skill" as const, goal: "完整演奏", status: "active" as const,
  currentStageId: "stage-1", createdAt: "2026-08-20T08:00:00Z", updatedAt: "2026-08-28T08:00:00Z",
  stages: [
    { id: "stage-1", pathId, position: 1, title: "稳定节拍", description: "练习节拍", completionCriteria: "保存录音", practiceActions: [], isActive: true, routeRevision: 1 },
    { id: "stage-2", pathId, position: 2, title: "完整演奏", description: "串联歌曲", completionCriteria: "完整录音", practiceActions: [], isActive: true, routeRevision: 1 },
  ],
};
const traces = [
  { id: "trace-1", content: "这个小节太难，做不出来", happenedAt: "2026-08-28T08:00:00Z", createdAt: "2026-08-28T08:00:00Z" },
  { id: "trace-2", content: "今天又卡在同一小节", happenedAt: "2026-08-27T08:00:00Z", createdAt: "2026-08-27T08:00:00Z" },
];

describe("createAdjustmentProposal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("忽略客户端类别和证据，重新读取当前 Path 足迹后创建精确提案", async () => {
    vi.mocked(getPathDetailForCurrentUser).mockResolvedValue({ path, traces, progressionEvents: [] });
    const rpc = vi.fn().mockResolvedValue({ data: "proposal-1", error: null });
    vi.mocked(createServerClient).mockResolvedValue({ rpc } as never);
    const formData = new FormData();
    formData.set("pathId", pathId);
    formData.set("category", "client-forged-category");
    formData.append("traceIds", "client-forged-trace");

    await expect(createAdjustmentProposal(formData)).resolves.toEqual({ ok: true, proposalId: "proposal-1" });
    expect(rpc).toHaveBeenCalledWith(
      "propose_path_adjustment",
      expect.objectContaining({
        p_path_id: pathId,
        p_category: "difficulty",
        p_trace_ids: ["trace-1", "trace-2"],
      }),
    );
    expect(JSON.stringify(rpc.mock.calls)).not.toContain("client-forged");
  });
});
