import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProfileHistory } from "./profile-history";
import type { ProfileSnapshot } from "./types";

const past: ProfileSnapshot = {
  id: "13000000-0000-4000-8000-000000000001",
  versionNumber: 1,
  capturedAt: "2026-08-01T08:00:00Z",
  reason: "baseline",
  items: [
    {
      id: "item-past",
      category: "preference",
      statement: "我偏好独自整理思路",
      normalizedTopic: "思考方式",
      classification: "user_fact",
      adoptionStatus: "adopted",
      evidenceStatus: "supported",
      effectiveFrom: "2026-08-01T08:00:00Z",
      effectiveTo: null,
      sources: [
        {
          id: "13100000-0000-4000-8000-000000000001",
          type: "record",
          label: "人生记录",
          happenedAt: "2026-08-01T08:00:00Z",
          available: false,
        },
      ],
    },
  ],
};

const current: ProfileSnapshot = {
  id: "13000000-0000-4000-8000-000000000002",
  versionNumber: 2,
  capturedAt: "2026-08-29T08:00:00Z",
  reason: "manual_fact",
  items: [
    {
      ...past.items[0],
      id: "item-current",
      statement: "我偏好先独自整理，再与他人讨论",
      sources: [{ ...past.items[0].sources[0], available: true }],
    },
  ],
};

describe("ProfileHistory", () => {
  it("只有一个真实时间点时显示明确空状态", () => {
    render(<ProfileHistory snapshots={[past]} />);

    expect(screen.getByRole("heading", { name: "档案历史" })).toBeVisible();
    expect(screen.getByText("还需要另一个真实时间点才能比较")).toBeVisible();
  });

  it("选择真实版本并展示当前与过去的确定性比较", () => {
    render(<ProfileHistory snapshots={[past, current]} />);

    expect(screen.getByLabelText("选择历史版本")).toHaveValue(past.id);
    expect(screen.getByText("2026年8月1日")).toBeVisible();
    expect(screen.getByText("2026年8月29日")).toBeVisible();
    expect(screen.getByText("版本原因：手工事实")).toBeVisible();
    expect(screen.getByText("1 项变化")).toBeVisible();
    expect(screen.getByRole("heading", { name: "发生变化" })).toBeVisible();
    expect(screen.getByText("我偏好独自整理思路")).toBeVisible();
    expect(screen.getByText("我偏好先独自整理，再与他人讨论")).toBeVisible();
    expect(screen.getByText("来源已删除或不可用")).toBeVisible();
    expect(screen.queryByText("一年前的我")).not.toBeInTheDocument();
    expect(screen.queryByText("这个时期没有此类变化。")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/score|percent|%|rank|radar/i);
  });

  it("只有实际相隔至少一年才使用一年前文案", () => {
    render(
      <ProfileHistory
        snapshots={[
          { ...past, capturedAt: "2025-08-01T08:00:00Z" },
          current,
        ]}
      />,
    );

    expect(screen.getByText("一年前的我")).toBeVisible();
  });
});
