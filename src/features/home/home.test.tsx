import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActivePaths } from "./active-paths";
import { CurrentSelf } from "./current-self";
import { projectHomeSnapshot } from "./queries";
import { RecentChanges } from "./recent-changes";
import type { HomeSnapshotInput } from "./types";

const emptyInput: HomeSnapshotInput = {
  profile: {
    id: "user-1",
    nickname: "行路人",
    lifeStage: null,
    currentSelf: null,
  },
  paths: [],
  records: [],
  progressions: [],
};

describe("此刻的我 Home", () => {
  it("为新用户展示真实空状态", () => {
    const snapshot = projectHomeSnapshot(emptyInput);
    render(
      <>
        <CurrentSelf profile={snapshot.profile} />
        <ActivePaths paths={snapshot.activePaths} />
        <RecentChanges changes={snapshot.recentChanges} />
      </>,
    );

    expect(screen.getByText("还没有填写人生阶段")).toBeInTheDocument();
    expect(screen.getByText("还没有正在走的 Path")).toBeInTheDocument();
    expect(screen.getByText("最近还没有留下变化。")).toBeInTheDocument();
  });

  it("一条 Path 时保留当前阶段且不产生百分比", () => {
    const snapshot = projectHomeSnapshot({
      ...emptyInput,
      paths: [
        {
          id: "path-1",
          title: "写作之径",
          currentStageTitle: "稳定写作",
          updatedAt: "2026-08-28T08:00:00Z",
        },
      ],
    });

    expect(snapshot.activePaths).toHaveLength(1);
    expect(snapshot.activePaths[0]).toEqual({
      id: "path-1",
      title: "写作之径",
      currentStageTitle: "稳定写作",
      updatedAt: "2026-08-28T08:00:00Z",
    });
    expect(snapshot.activePaths[0]).not.toHaveProperty("percentage");
  });

  it("多条 Path 只取最近四条，并按发生时间合并记录与进境", () => {
    const snapshot = projectHomeSnapshot({
      ...emptyInput,
      paths: Array.from({ length: 5 }, (_, index) => ({
        id: `path-${index}`,
        title: `Path ${index}`,
        currentStageTitle: `阶段 ${index}`,
        updatedAt: `2026-08-2${index + 1}T08:00:00Z`,
      })),
      records: [
        {
          id: "record-1",
          type: "belief",
          content: "新的认识",
          happenedAt: "2026-08-28T09:00:00Z",
          pathTitles: [],
        },
      ],
      progressions: [
        {
          id: "progression-1",
          pathTitle: "写作之径",
          targetStageTitle: "稳定写作",
          reason: "形成节奏",
          happenedAt: "2026-08-28T10:00:00Z",
        },
      ],
    });

    expect(snapshot.activePaths).toHaveLength(4);
    expect(snapshot.latestProgression?.id).toBe("progression-1");
    expect(snapshot.recentChanges.map((change) => change.id)).toEqual([
      "progression-1",
      "record-1",
    ]);
  });
});
