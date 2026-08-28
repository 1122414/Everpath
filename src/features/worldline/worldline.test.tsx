import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { WorldSelector } from "./world-selector";
import { WorldlineResult } from "./worldline-result";

const session = {
  id: "83000000-0000-4000-8000-000000000001",
  presetWorld: "magic" as const,
  realReferences: [
    {
      sourceType: "path" as const,
      sourceId: "81000000-0000-4000-8000-000000000001",
      summary: "写作之径：完成一组短篇",
    },
  ],
  role: "星图档案师",
  explanation: "你会整理长期留下的真实记录。",
  simulation: "你在旧塔中展开一张会随选择变化的星图。",
  createdAt: "2026-08-28T12:00:00Z",
};

describe("Worldline Lite", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("空状态提供三个固定世界，不提供聊天或世界规则编辑", () => {
    render(<WorldSelector initialSession={null} />);

    expect(screen.getByRole("radio", { name: /魔法文明/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /赛博都市/ })).toBeVisible();
    expect(screen.getByRole("radio", { name: /中世纪/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "开始短推演" })).toBeVisible();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByText(/编辑世界规则/)).not.toBeInTheDocument();
  });

  it("显示加载状态，并把档案不足呈现为可恢复状态", async () => {
    const user = userEvent.setup();
    let resolveResponse: (response: Response) => void = () => undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(
        new Promise((resolve) => {
          resolveResponse = resolve;
        }),
      ),
    );
    render(<WorldSelector initialSession={null} />);

    await user.click(screen.getByRole("button", { name: "开始短推演" }));
    expect(screen.getByRole("button", { name: "开始短推演" })).toHaveAttribute(
      "aria-busy",
      "true",
    );

    resolveResponse(
      Response.json(
        {
          error: {
            code: "INSUFFICIENT_PROFILE",
            message: "先补充一条 Path、人生记录或“此刻的我”，再开始推演。",
          },
        },
        { status: 422 },
      ),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "先补充一条 Path、人生记录或“此刻的我”，再开始推演。",
    );
    expect(screen.getByRole("button", { name: "再次尝试" })).toBeVisible();
  });

  it("成功后把现实依据与虚构推演分区展示", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ session })),
    );
    render(<WorldSelector initialSession={null} />);

    await user.click(screen.getByRole("button", { name: "开始短推演" }));

    expect(await screen.findByRole("heading", { name: "这个世界中的你" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "为什么会这样" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "参考了现实中的" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "短推演" })).toBeVisible();
    expect(screen.getByText(session.realReferences[0].summary)).toBeVisible();
    expect(screen.getByText(session.simulation)).toBeVisible();
  });

  it("已保存会话可直接展示，失败时保留上次结果", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { error: { code: "AI_PROVIDER_ERROR", message: "推演失败，请稍后重试。" } },
          { status: 502 },
        ),
      ),
    );
    render(<WorldSelector initialSession={session} />);

    expect(screen.getByText(session.role)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "再看一条世界线" }));
    await user.click(screen.getByRole("button", { name: "开始短推演" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("推演失败，请稍后重试。");
    expect(screen.getByText(session.role)).toBeVisible();
  });

  it("结果组件从语义上隔离真实引用和虚构正文", () => {
    render(<WorldlineResult session={session} />);

    expect(screen.getByTestId("worldline-real-references")).toHaveTextContent(
      session.realReferences[0].summary,
    );
    expect(screen.getByTestId("worldline-fiction")).toHaveTextContent(session.simulation);
    expect(screen.getByTestId("worldline-fiction")).not.toHaveTextContent(
      session.realReferences[0].summary,
    );
  });
});
