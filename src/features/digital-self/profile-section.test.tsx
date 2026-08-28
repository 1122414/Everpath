import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createProfileFact, reviewProfileInference } from "./actions";
import { requestProfileCandidates } from "./api-client";
import { ProfileSection } from "./profile-section";
import type { ProfileItem } from "./types";

vi.mock("./actions", () => ({
  createProfileFact: vi.fn(),
  reviewProfileInference: vi.fn(),
}));
vi.mock("./api-client", () => ({ requestProfileCandidates: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const baseItem: ProfileItem = {
  id: "12600000-0000-4000-8000-000000000001",
  category: "preference",
  statement: "我偏好用公开反馈改进表达",
  normalizedTopic: "表达反馈偏好",
  classification: "user_fact",
  adoptionStatus: "adopted",
  evidenceStatus: "supported",
  effectiveFrom: "2026-08-01T08:00:00Z",
  updatedAt: "2026-08-29T08:00:00Z",
  sources: [
    {
      id: "source-1",
      type: "profile",
      label: "用户主动声明",
      happenedAt: "2026-08-01T08:00:00Z",
    },
  ],
};

describe("ProfileSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createProfileFact).mockResolvedValue({ ok: true });
    vi.mocked(reviewProfileInference).mockResolvedValue({ ok: true });
    vi.mocked(requestProfileCandidates).mockResolvedValue({ candidates: [], createdIds: [] });
  });

  it("同时用文字标签展示用户事实、有证据推断、不确定推断和来源", () => {
    render(
      <ProfileSection
        items={[
          baseItem,
          {
            ...baseItem,
            id: "item-2",
            statement: "多次记录支持表达结构正在改善",
            classification: "evidence_inference",
            adoptionStatus: "pending",
            sources: [{ ...baseItem.sources[0], id: "source-2", type: "record", label: "第二次公开分享" }],
          },
          {
            ...baseItem,
            id: "item-3",
            statement: "可能更愿意通过公开反馈学习",
            classification: "uncertain_inference",
            adoptionStatus: "pending",
            sources: [{ ...baseItem.sources[0], id: "source-3", type: "record", label: "第一次公开分享" }],
          },
        ]}
      />,
    );

    expect(screen.getByText("用户事实")).toBeVisible();
    expect(screen.getByText("有证据推断")).toBeVisible();
    expect(screen.getByText("不确定推断")).toBeVisible();
    expect(screen.getByText("来源：用户主动声明")).toBeVisible();
    expect(screen.getByText("来源：第二次公开分享")).toBeVisible();
  });

  it("拒绝推断通过审阅 action，界面不删除原陈述", async () => {
    const user = userEvent.setup();
    const inference = {
      ...baseItem,
      classification: "uncertain_inference" as const,
      adoptionStatus: "pending" as const,
      statement: "可能更愿意通过公开反馈学习",
    };
    render(<ProfileSection items={[inference]} />);

    await user.click(screen.getByRole("button", { name: "拒绝这条推断" }));
    await waitFor(() => expect(reviewProfileInference).toHaveBeenCalledOnce());

    const submitted = vi.mocked(reviewProfileInference).mock.calls[0][0];
    expect(submitted.get("itemId")).toBe(inference.id);
    expect(submitted.get("decision")).toBe("reject");
    expect(submitted.get("expectedUpdatedAt")).toBe(inference.updatedAt);
    expect(screen.getByText(inference.statement)).toBeVisible();
  });

  it("生成失败时保留档案并提供明确重试", async () => {
    const user = userEvent.setup();
    vi.mocked(requestProfileCandidates).mockRejectedValue(new Error("private error"));
    render(<ProfileSection items={[baseItem]} />);

    await user.click(screen.getByRole("button", { name: "生成待核对内容" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "待核对内容生成失败，请稍后重试。",
    );
    expect(screen.getByRole("button", { name: "重新生成待核对内容" })).toBeVisible();
    expect(screen.getByText(baseItem.statement)).toBeVisible();
  });
});
