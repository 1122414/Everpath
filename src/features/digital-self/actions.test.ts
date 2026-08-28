import { beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";

import {
  appendBeliefVersion,
  createBeliefTopic,
  createProfileFact,
  decideBeliefTopicSuggestion,
  reviewProfileInference,
} from "./actions";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe("Digital Self Profile actions", () => {
  const rpc = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({ rpc } as never);
    rpc.mockResolvedValue({ data: "item-id", error: null });
  });

  it("无效用户事实不会调用数据库，并保留稳定错误", async () => {
    const formData = new FormData();
    formData.set("category", "skill");
    formData.set("statement", "");
    formData.set("normalizedTopic", "表达能力");
    formData.set("effectiveFrom", "2026-08-29");

    await expect(createProfileFact(formData)).resolves.toEqual({
      ok: false,
      message: "请补全档案事实后重试。",
    });
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("明确事实只通过受保护 RPC 保存", async () => {
    const formData = new FormData();
    formData.set("category", "preference");
    formData.set("statement", "我偏好先实践再复盘");
    formData.set("normalizedTopic", "实践偏好");
    formData.set("effectiveFrom", "2026-08-29");

    await expect(createProfileFact(formData)).resolves.toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("create_profile_fact", {
      p_category: "preference",
      p_statement: "我偏好先实践再复盘",
      p_normalized_topic: "实践偏好",
      p_effective_from: "2026-08-29",
    });
  });

  it("推断决定携带并发时间戳，数据库失败时不泄露内部错误", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private RLS detail") });
    const formData = new FormData();
    formData.set("itemId", "12600000-0000-4000-8000-000000000001");
    formData.set("decision", "correct");
    formData.set("correctedStatement", "我已开始用公开反馈改善表达");
    formData.set("expectedUpdatedAt", "2026-08-29T08:00:00Z");

    await expect(reviewProfileInference(formData)).resolves.toEqual({
      ok: false,
      message: "档案已经变化或暂时无法保存，请刷新后重试。",
    });
    expect(rpc).toHaveBeenCalledWith("review_profile_inference", {
      p_profile_item_id: "12600000-0000-4000-8000-000000000001",
      p_decision: "correct",
      p_corrected_statement: "我已开始用公开反馈改善表达",
      p_expected_updated_at: "2026-08-29T08:00:00Z",
    });
  });
});

describe("Belief history actions", () => {
  const rpc = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({ rpc } as never);
    rpc.mockResolvedValue({ data: "belief-id", error: null });
  });

  it("新主题与同主题追加只通过受保护 RPC", async () => {
    const createData = new FormData();
    createData.set("title", "行动的价值");
    createData.set("normalizedTopic", "行动价值");
    createData.set("content", "微小行动值得长期坚持");
    createData.set("effectiveFrom", "2026-06-01");
    createData.set("recordId", "14100000-0000-4000-8000-000000000001");
    await expect(createBeliefTopic(createData)).resolves.toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("create_belief_topic", {
      p_title: "行动的价值",
      p_normalized_topic: "行动价值",
      p_content: "微小行动值得长期坚持",
      p_effective_from: "2026-06-01",
      p_record_id: "14100000-0000-4000-8000-000000000001",
    });

    const appendData = new FormData();
    appendData.set("topicId", "14200000-0000-4000-8000-000000000001");
    appendData.set("content", "持续行动也需要允许休息");
    appendData.set("effectiveFrom", "2026-07-01");
    appendData.set("recordId", "");
    await expect(appendBeliefVersion(appendData)).resolves.toEqual({ ok: true });
    expect(rpc).toHaveBeenLastCalledWith("append_belief_version", {
      p_topic_id: "14200000-0000-4000-8000-000000000001",
      p_content: "持续行动也需要允许休息",
      p_effective_from: "2026-07-01",
      p_record_id: null,
    });
  });

  it("合并建议决定是明确枚举，失败不泄露数据库细节", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private") });
    const formData = new FormData();
    formData.set("suggestionId", "14300000-0000-4000-8000-000000000001");
    formData.set("decision", "separate");

    await expect(decideBeliefTopicSuggestion(formData)).resolves.toEqual({
      ok: false,
      message: "信念主题决定暂时无法保存，请稍后重试。",
    });
    expect(rpc).toHaveBeenCalledWith("decide_belief_topic_suggestion", {
      p_suggestion_id: "14300000-0000-4000-8000-000000000001",
      p_decision: "separate",
    });
  });
});
