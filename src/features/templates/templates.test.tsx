import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createPath } from "@/features/paths/actions";

import { officialPathTemplatesSchema } from "./schema";
import { TemplatePicker } from "./template-picker";
import type { OfficialPathTemplate } from "./types";

vi.mock("@/features/paths/actions", () => ({
  createPath: vi.fn(),
}));

const templates: OfficialPathTemplate[] = [
  {
    key: "guitar-foundations",
    version: 1,
    source: "Everpath 官方",
    title: "吉他入门：从节拍到完整演奏",
    type: "skill",
    goal: "完整演奏一首喜欢的歌曲",
    summary: "用节拍、和弦转换和完整演奏建立反馈。",
    stages: [
      { order: 1, title: "稳定节拍", description: "练习节拍", completionCriteria: "保存录音" },
      { order: 2, title: "完整演奏", description: "串联歌曲", completionCriteria: "完整录音" },
    ],
    stallCategories: ["节拍不稳"],
    resourceCategories: ["节拍训练"],
  },
  {
    key: "practical-web-programming",
    version: 1,
    source: "Everpath 官方",
    title: "实战 Web 编程：从需求到上线",
    type: "skill",
    goal: "独立交付一个 Web 应用",
    summary: "用真实项目练习拆解、交付和调试。",
    stages: [
      { order: 1, title: "需求拆解", description: "拆分需求", completionCriteria: "功能清单" },
      { order: 2, title: "公开上线", description: "部署应用", completionCriteria: "公开链接" },
    ],
    stallCategories: ["范围失控"],
    resourceCategories: ["Web 基础"],
  },
  {
    key: "smaller-starts",
    version: 1,
    source: "Everpath 官方",
    title: "修正拖延：练习更小的开始",
    type: "cultivation",
    goal: "降低重要事情的启动阻力",
    summary: "观察阻力并练习小启动。",
    stages: [
      { order: 1, title: "观察阻力", description: "记录现场", completionCriteria: "三次观察" },
      { order: 2, title: "更小开始", description: "缩小动作", completionCriteria: "三次启动" },
    ],
    stallCategories: ["任务过大"],
    resourceCategories: ["任务拆分"],
  },
];

describe("官方 Path 模板", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createPath).mockImplementation(async (formData) => ({
      ok: false,
      formError: "测试中保留表单",
      fieldErrors: {},
      values: {
        title: String(formData.get("title")),
        type: String(formData.get("type")) as "skill",
        goal: String(formData.get("goal")),
        stages: formData.getAll("stageTitle").map((title, index) => ({
          title: String(title),
          description: String(formData.getAll("stageDescription")[index] ?? ""),
          completionCriteria: String(formData.getAll("stageCompletionCriteria")[index] ?? ""),
        })),
      },
    }));
  });

  it("只接受三套结构完整且阶段顺序连续的官方模板", () => {
    expect(officialPathTemplatesSchema.parse(templates)).toHaveLength(3);
    expect(() =>
      officialPathTemplatesSchema.parse([
        { ...templates[0], stages: templates[0].stages.map((stage) => ({ ...stage, order: 2 })) },
      ]),
    ).toThrow();
  });

  it("展示三张领域不同的卡片及稳定来源和版本", () => {
    render(<TemplatePicker templates={templates} />);

    expect(screen.getByRole("heading", { name: templates[0].title })).toBeVisible();
    expect(screen.getByRole("heading", { name: templates[1].title })).toBeVisible();
    expect(screen.getByRole("heading", { name: templates[2].title })).toBeVisible();
    expect(screen.getAllByText("Everpath 官方 · v1")).toHaveLength(3);
    expect(screen.getByText("节拍训练")).toBeVisible();
    expect(screen.getByText("Web 基础")).toBeVisible();
    expect(screen.getByText("任务拆分")).toBeVisible();
  });

  it("选择模板后仍可编辑，并在确认时提交固定的模板键与版本", async () => {
    const user = userEvent.setup();
    render(<TemplatePicker templates={templates} />);

    await user.click(screen.getByRole("button", { name: `使用${templates[0].title}` }));
    expect(screen.getByRole("heading", { name: "编辑官方模板草案" })).toBeVisible();
    expect(screen.getByLabelText("Path 名称")).toHaveValue(templates[0].title);
    expect(screen.getByLabelText("阶段 1 名称")).toHaveValue("稳定节拍");

    await user.clear(screen.getByLabelText("Path 名称"));
    await user.type(screen.getByLabelText("Path 名称"), "我的吉他练习之径");
    await user.clear(screen.getByLabelText("阶段 1 名称"));
    await user.type(screen.getByLabelText("阶段 1 名称"), "我修改过的节拍阶段");
    await user.click(screen.getByRole("button", { name: "确认建立 Path" }));

    await waitFor(() => expect(createPath).toHaveBeenCalledOnce());
    const submitted = vi.mocked(createPath).mock.calls[0][0];
    expect(submitted.get("templateKey")).toBe("guitar-foundations");
    expect(submitted.get("templateVersion")).toBe("1");
    expect(submitted.get("title")).toBe("我的吉他练习之径");
    expect(submitted.getAll("stageTitle")[0]).toBe("我修改过的节拍阶段");
  });
});
