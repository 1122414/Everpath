import { describe, expect, test } from "vitest";

import { FakeAiProvider } from "./fake-provider";
import { createAiProvider } from "./index";
import { AiProviderOutputError, AiProviderTimeoutError } from "./provider";

const pathInput = {
  goal: "建立稳定的前端工程实践能力",
  context: "已经掌握 React 基础",
};

const worldlineInput = {
  presetWorld: "蒸汽幻想世界",
  profileSummary: "正在成长为可靠的前端工程师",
  pathSummaries: ["前端工程实践"],
  recentRecords: ["完成了第一个可访问组件"],
};

describe("FakeAiProvider", () => {
  test("从输入确定性地产生合法 Path Draft 与 Worldline Lite", async () => {
    const provider = new FakeAiProvider();

    const draft = await provider.generatePathDraft(pathInput);
    const worldline = await provider.generateWorldlineLite(worldlineInput);

    expect(draft.goal).toBe(pathInput.goal);
    expect(draft.stages).toHaveLength(3);
    expect(draft.stages.map((stage) => stage.order)).toEqual([1, 2, 3]);
    expect(worldline.explanation).toContain(worldlineInput.profileSummary);
    expect(worldline.realReferences[0]?.summary).toBe(
      worldlineInput.recentRecords[0],
    );
  });

  test("超时模式返回可识别的 timeout error", async () => {
    const provider = new FakeAiProvider({ mode: "timeout" });

    await expect(provider.generatePathDraft(pathInput)).rejects.toBeInstanceOf(
      AiProviderTimeoutError,
    );
  });

  test("非法原始结果在返回前被 Schema 拒绝", async () => {
    const provider = new FakeAiProvider({ mode: "invalid" });

    await expect(provider.generatePathDraft(pathInput)).rejects.toBeInstanceOf(
      AiProviderOutputError,
    );
  });

  test("空结果在返回前被拒绝", async () => {
    const provider = new FakeAiProvider({ mode: "empty" });

    await expect(provider.generateWorldlineLite(worldlineInput)).rejects.toBeInstanceOf(
      AiProviderOutputError,
    );
  });
});

describe("createAiProvider", () => {
  test("缺少服务端 OPENAI_API_KEY 时显式返回 unavailable", () => {
    expect(createAiProvider({})).toEqual({
      status: "unavailable",
      reason: "missing_api_key",
    });
  });

  test("开发和测试环境可显式启用 Fake Provider", () => {
    const availability = createAiProvider({
      NODE_ENV: "test",
      AI_PROVIDER: "fake",
    });

    expect(availability.status).toBe("ready");
    if (availability.status === "ready") {
      expect(availability.provider).toBeInstanceOf(FakeAiProvider);
    }
  });

  test("生产环境拒绝 Fake Provider", () => {
    expect(
      createAiProvider({ NODE_ENV: "production", AI_PROVIDER: "fake" }),
    ).toEqual({
      status: "unavailable",
      reason: "fake_provider_forbidden",
    });
  });
});
