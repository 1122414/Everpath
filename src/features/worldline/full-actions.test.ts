import { beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";
import { createCustomWorldRulesAction, createWorldlineAction, forkWorldlineBranchAction } from "./full-actions";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe("full Worldline actions", () => {
  const rpc = vi.fn();
  const snapshot = { id: "17100000-0000-4000-8000-000000000001", version_number: 2, captured_at: "2026-08-29T00:00:00Z", snapshot: { items: [
    { id: "17200000-0000-4000-8000-000000000001", category: "skill", statement: "擅长拆解问题", normalizedTopic: "problem", classification: "user_fact", adoptionStatus: "adopted", evidenceStatus: "supported", effectiveFrom: "2026-08-29T00:00:00Z", effectiveTo: null, sources: [] },
    { id: "17200000-0000-4000-8000-000000000002", category: "correction", statement: "压力下容易仓促", normalizedTopic: "pressure", classification: "user_fact", adoptionStatus: "adopted", evidenceStatus: "supported", effectiveFrom: "2026-08-29T00:00:00Z", effectiveTo: null, sources: [] },
  ] } };
  const template = { id: "17300000-0000-4000-8000-000000000001", rules: { society: "guild", technology: "low", supernatural: "systematic", resources: "scarce", mortality: "recoverable", education: "academy", prohibition: "魔法契约必须记录代价" } };

  beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockResolvedValue({ data: "worldline-id", error: null });
    const from = vi.fn((table: string) => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: table === "profile_snapshots" ? snapshot : template, error: null }) })),
          maybeSingle: vi.fn().mockResolvedValue({ data: table === "profile_snapshots" ? snapshot : template, error: null }),
        })),
      })),
    }));
    vi.mocked(createServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-a" } } }) }, from, rpc } as never);
  });

  it("rejects custom conflicts before calling the database", async () => {
    const data = new FormData();
    data.set("name", "冲突世界");
    data.set("rules", JSON.stringify({ society: "communal", technology: "advanced", supernatural: "rare", resources: "balanced", mortality: "permanent", education: "apprenticeship", prohibition: "资源需登记" }));
    await expect(createCustomWorldRulesAction(data)).resolves.toEqual({ ok: false, message: "先进技术不能只依赖学徒制教育。" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rebuilds initial state server-side from an owned snapshot and template", async () => {
    const data = new FormData();
    data.set("snapshotId", snapshot.id);
    data.set("ruleKind", "template");
    data.set("ruleId", template.id);
    data.set("title", "符文人生");
    data.set("mappings", JSON.stringify([
      { sourceProfileItemId: snapshot.snapshot.items[0].id, kind: "strength", worldAttribute: "符文结构理解", rationale: "真实技能映射", status: "confirmed" },
      { sourceProfileItemId: snapshot.snapshot.items[1].id, kind: "limitation", worldAttribute: "高压施法容易仓促", rationale: "真实修正限制", status: "confirmed" },
    ]));
    await expect(createWorldlineAction(data)).resolves.toEqual({ ok: true, id: "worldline-id" });
    expect(rpc).toHaveBeenCalledWith("create_worldline", expect.objectContaining({ p_snapshot_id: snapshot.id, p_rule_kind: "template", p_rule_id: template.id, p_initial_state: expect.objectContaining({ abilities: ["符文结构理解"], limitations: ["高压施法容易仓促"] }) }));
  });

  it("fork action validates ids and redacts storage errors", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private database detail") });
    const data = new FormData(); data.set("eventId", "17400000-0000-4000-8000-000000000001"); data.set("label", "谨慎分支");
    await expect(forkWorldlineBranchAction(data)).resolves.toEqual({ ok: false, message: "分支暂时无法建立，请刷新后重试。" });
  });
});
