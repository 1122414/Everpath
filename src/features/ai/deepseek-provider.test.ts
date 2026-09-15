// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

import { createAiProvider, createSensitiveContextAiProvider } from "./index";
import { AiProviderOutputError } from "./provider";

const draft = {
  title: "英语自在表达",
  type: "skill",
  goal: "练习英语口语",
  stages: [
    { order: 1, title: "日常表达", description: "练习介绍自己", suggestedEvidence: ["一段自我介绍"] },
    { order: 2, title: "自然交流", description: "练习日常对话", suggestedEvidence: ["一次完整对话"] },
  ],
};

function mockTransport(output = JSON.stringify(draft)) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json({
    id: "resp_test", object: "response", created_at: 1, status: "completed",
    error: null, incomplete_details: null, instructions: null,
    model: "deepseek-flash", parallel_tool_calls: true, tools: [],
    tool_choice: "auto", temperature: 1, top_p: 1, metadata: {},
    output: [{
      id: "msg_test", type: "message", status: "completed", role: "assistant",
      content: [{ type: "output_text", text: output, annotations: [] }],
    }],
    usage: { input_tokens: 10, output_tokens: 20, total_tokens: 30,
      input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } },
  }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

test("DeepSeek uses its own endpoint, key and Flash model even when OpenAI is configured", async () => {
  const fetch = mockTransport();
  const result = createAiProvider({
    AI_PROVIDER: " deepseek ", DEEPSEEK_API_KEY: " test-deepseek-key ",
    OPENAI_API_KEY: "test-openai-key", OPENAI_MODEL: "other-model",
  });
  expect(result.status).toBe("ready");
  if (result.status !== "ready") throw new Error("Provider unavailable");
  expect(await result.provider.generatePathDraft({ goal: "练习英语口语" })).toEqual(draft);
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, init] = fetch.mock.calls[0];
  expect(String(url)).toBe("https://api.deepseek.com/responses");
  expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-deepseek-key");
  expect(JSON.parse(String(init?.body))).toMatchObject({
    model: "deepseek-flash",
    text: { format: { type: "json_schema", name: "everpath_path_draft", strict: true } },
  });
});

test("DeepSeek never falls back to an OpenAI credential when its key is absent or blank", () => {
  for (const key of [undefined, "", "   "]) {
    expect(createAiProvider({ AI_PROVIDER: "deepseek", DEEPSEEK_API_KEY: key,
      OPENAI_API_KEY: "test-openai-key" })).toEqual({ status: "unavailable", reason: "missing_api_key" });
  }
});

test("DeepSeek rejects structurally invalid output before it becomes an editable path", async () => {
  mockTransport('{"title":"缺少阶段"}');
  const result = createAiProvider({ AI_PROVIDER: "deepseek", DEEPSEEK_API_KEY: "test-deepseek-key" });
  expect(result.status).toBe("ready");
  if (result.status !== "ready") throw new Error("Provider unavailable");
  await expect(result.provider.generatePathDraft({ goal: "练习英语口语" })).rejects.toBeInstanceOf(AiProviderOutputError);
});

test("configuring DeepSeek does not enable private profile export", () => {
  expect(createSensitiveContextAiProvider({ AI_PROVIDER: "deepseek", DEEPSEEK_API_KEY: "test-deepseek-key" }))
    .toEqual({ status: "unavailable", reason: "sensitive_context_disabled" });
});

test("existing default OpenAI routing stays unchanged", async () => {
  const fetch = mockTransport();
  const result = createAiProvider({ OPENAI_API_KEY: "test-openai-key" });
  if (result.status !== "ready") throw new Error("Provider unavailable");
  await result.provider.generatePathDraft({ goal: "练习英语口语" });
  const [url, init] = fetch.mock.calls[0];
  expect(String(url)).toBe("https://api.openai.com/v1/responses");
  expect(JSON.parse(String(init?.body)).model).toBe("gpt-5.6");
});
