import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { reviewLifeRelation } from "./actions";
import { LifeRelations } from "./life-relations";
import type { LifeRelation } from "./types";

vi.mock("./actions", () => ({ reviewLifeRelation: vi.fn() }));
vi.mock("./api-client", () => ({ requestLifeRelationCandidates: vi.fn().mockResolvedValue({ candidates: [], createdIds: [] }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const relation: LifeRelation = {
  id: "15500000-0000-4000-8000-000000000001",
  from: { type: "record", id: "15300000-0000-4000-8000-000000000001", label: "创业复盘记录", happenedAt: "2026-04-01T08:00:00Z" },
  to: { type: "belief_version", id: "15400000-0000-4000-8000-000000000001", label: "反馈价值 v2", happenedAt: "2026-05-01T08:00:00Z" },
  relationType: "challenged",
  statement: "创业复盘记录可能挑战了信念 v2",
  status: "proposed",
  updatedAt: "2026-08-29T08:00:00Z",
  evidence: [{ type: "record", id: "15300000-0000-4000-8000-000000000001", label: "创业复盘记录", happenedAt: "2026-04-01T08:00:00Z" }],
};

describe("LifeRelations", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(reviewLifeRelation).mockResolvedValue({ ok: true }); });
  it("以文字展示端点、日期、类型、状态与证据来源", () => {
    render(<LifeRelations relations={[relation]} />);
    expect(screen.getByText("创业复盘记录可能挑战了信念 v2")).toBeVisible();
    expect(screen.getByText("挑战", { selector: "span" })).toBeVisible();
    expect(screen.getByText("待核对", { selector: "span" })).toBeVisible();
    expect(screen.getByText(/2026年4月1日/)).toBeVisible();
    expect(screen.getByRole("link", { name: "依据：创业复盘记录" })).toBeVisible();
    expect(screen.queryByText(/关系图|graph/i)).not.toBeInTheDocument();
  });
  it("拒绝操作可由键盘触发并携带并发时间戳", async () => {
    const user = userEvent.setup(); render(<LifeRelations relations={[relation]} />);
    await user.click(screen.getByRole("button", { name: "拒绝这条关系" }));
    await waitFor(() => expect(reviewLifeRelation).toHaveBeenCalledOnce());
    const data = vi.mocked(reviewLifeRelation).mock.calls[0][0];
    expect(data.get("decision")).toBe("reject"); expect(data.get("expectedUpdatedAt")).toBe(relation.updatedAt);
  });
  it("空状态与局部错误不影响其他模块", () => {
    const { rerender } = render(<LifeRelations relations={[]} />);
    expect(screen.getByText("还没有可核对的人生关系")).toBeVisible();
    rerender(<LifeRelations relations={[]} loadError />);
    expect(screen.getByRole("alert")).toHaveTextContent("人生关系暂时无法读取");
  });
});
