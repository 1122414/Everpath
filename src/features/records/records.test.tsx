import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";

import { createRecord } from "./actions";
import { initialRecordPathIds } from "./record-composer";
import { RecordCard } from "./record-card";
import { recordCreateSchema } from "./schema";
import { RECORD_TYPE_LABELS } from "./types";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe("全局人生记录", () => {
  beforeEach(() => vi.clearAllMocks());

  it("提供五种稳定类型和友好标签", () => {
    expect(RECORD_TYPE_LABELS).toEqual({
      trace: "一次进展",
      milestone: "一个人生节点",
      belief: "一个新的认识",
      correction: "一个想改变的问题",
      achievement: "一项成就",
    });
  });

  it("要求内容和日期，允许零 Path，并去重多个 Path IDs", () => {
    expect(
      recordCreateSchema.safeParse({ type: "trace", content: "", happenedAt: "", pathIds: [] })
        .success,
    ).toBe(false);

    expect(
      recordCreateSchema.parse({
        type: "belief",
        content: "  我开始相信长期积累  ",
        happenedAt: "2026-08-28",
        pathIds: [
          "61000000-0000-4000-8000-000000000001",
          "61000000-0000-4000-8000-000000000001",
          "61000000-0000-4000-8000-000000000002",
        ],
      }),
    ).toMatchObject({
      content: "我开始相信长期积累",
      pathIds: [
        "61000000-0000-4000-8000-000000000001",
        "61000000-0000-4000-8000-000000000002",
      ],
    });
  });

  it("从 Path 上下文打开时默认选中当前 Path", () => {
    expect(initialRecordPathIds("61000000-0000-4000-8000-000000000001")).toEqual([
      "61000000-0000-4000-8000-000000000001",
    ]);
    expect(initialRecordPathIds()).toEqual([]);
  });

  it("服务端所有权失败时保留输入并显示通用错误", async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      rpc: vi.fn().mockResolvedValue({ data: null, error: new Error("RLS details") }),
    } as never);
    const formData = new FormData();
    formData.set("type", "achievement");
    formData.set("content", "完成作品");
    formData.set("happenedAt", "2026-08-28");
    formData.append("pathIds", "61000000-0000-4000-8000-000000000001");

    await expect(createRecord(formData)).resolves.toEqual({
      ok: false,
      formError: "保存记录失败，请确认关联的 Path 后重试。",
      fieldErrors: {},
      values: {
        type: "achievement",
        content: "完成作品",
        happenedAt: "2026-08-28",
        pathIds: ["61000000-0000-4000-8000-000000000001"],
      },
    });
  });

  it("记录卡同时显示类型文字、日期和 Path 标签", () => {
    render(
      <RecordCard
        record={{
          id: "record-1",
          type: "milestone",
          content: "搬到新的城市",
          happenedAt: "2026-08-28T08:00:00Z",
          createdAt: "2026-08-28T08:00:00Z",
          paths: [{ id: "path-1", title: "城市探索" }],
        }}
      />,
    );
    expect(screen.getByText("一个人生节点")).toBeInTheDocument();
    expect(screen.getByText("城市探索")).toBeInTheDocument();
    expect(screen.getByText("搬到新的城市")).toBeInTheDocument();
  });
});
