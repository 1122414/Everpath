import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  appendBeliefVersion,
  createBeliefTopic,
  decideBeliefTopicSuggestion,
} from "./actions";
import { BeliefHistory } from "./belief-history";
import type { BeliefTopic, BeliefTopicSuggestion } from "./types";

vi.mock("./actions", () => ({
  appendBeliefVersion: vi.fn(),
  createBeliefTopic: vi.fn(),
  decideBeliefTopicSuggestion: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const topic: BeliefTopic = {
  id: "14200000-0000-4000-8000-000000000001",
  title: "行动的价值",
  normalizedTopic: "行动价值",
  versions: [
    {
      id: "14400000-0000-4000-8000-000000000001",
      versionNumber: 1,
      content: "微小行动值得长期坚持",
      effectiveFrom: "2026-06-01T08:00:00Z",
      effectiveTo: "2026-07-01T08:00:00Z",
      changeKind: "introduced",
      sources: [{
        id: "14100000-0000-4000-8000-000000000001",
        label: "信念记录",
        happenedAt: "2026-06-01T08:00:00Z",
        available: true,
      }],
    },
    {
      id: "14400000-0000-4000-8000-000000000002",
      versionNumber: 2,
      content: "持续行动也需要允许休息",
      effectiveFrom: "2026-07-01T08:00:00Z",
      effectiveTo: null,
      changeKind: "revised",
      sources: [],
    },
  ],
};

const suggestion: BeliefTopicSuggestion = {
  id: "14300000-0000-4000-8000-000000000001",
  suggestedTopicId: topic.id,
  suggestedTopicTitle: topic.title,
  proposedTitle: "行动与休息",
  proposedNormalizedTopic: "行动价值",
  proposedContent: "休息也是长期行动的一部分",
  proposedEffectiveFrom: "2026-08-01T08:00:00Z",
  sourceRecordId: "14100000-0000-4000-8000-000000000003",
};

describe("BeliefHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createBeliefTopic).mockResolvedValue({ ok: true });
    vi.mocked(appendBeliefVersion).mockResolvedValue({ ok: true });
    vi.mocked(decideBeliefTopicSuggestion).mockResolvedValue({ ok: true });
  });

  it("没有主题时显示空状态和新主题表单", () => {
    render(<BeliefHistory topics={[]} suggestions={[]} beliefRecords={[]} />);

    expect(screen.getByRole("heading", { name: "信念版本" })).toBeVisible();
    expect(screen.getByText("还没有信念主题")).toBeVisible();
    expect(screen.getByRole("button", { name: "建立信念主题" })).toBeVisible();
  });

  it("按版本保留旧文本、具体版本来源与当前版本", () => {
    render(<BeliefHistory topics={[topic]} suggestions={[]} beliefRecords={[]} />);

    expect(screen.getByText("微小行动值得长期坚持")).toBeVisible();
    expect(screen.getByText("持续行动也需要允许休息")).toBeVisible();
    expect(screen.getByText("v1 · 引入 · 2026年6月1日")).toBeVisible();
    expect(screen.getByText("v2 · 修正 · 2026年7月1日 · 当前")).toBeVisible();
    expect(screen.getByText("来源：信念记录")).toBeVisible();
  });

  it("合并建议必须由用户明确选择同一主题或分开保留", async () => {
    const user = userEvent.setup();
    render(<BeliefHistory topics={[topic]} suggestions={[suggestion]} beliefRecords={[]} />);

    expect(screen.getByText("休息也是长期行动的一部分")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "作为同一主题的新版本" }));
    await waitFor(() => expect(decideBeliefTopicSuggestion).toHaveBeenCalledOnce());
    const submitted = vi.mocked(decideBeliefTopicSuggestion).mock.calls[0][0];
    expect(submitted.get("suggestionId")).toBe(suggestion.id);
    expect(submitted.get("decision")).toBe("merge");
  });

  it("读取失败保持明确局部错误", () => {
    render(
      <BeliefHistory topics={[]} suggestions={[]} beliefRecords={[]} loadError />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("信念版本暂时无法读取");
  });
});
