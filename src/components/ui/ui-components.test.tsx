import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CheckCircle2 } from "lucide-react";
import { expect, test } from "vitest";

import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Input } from "./input";
import { Tag } from "./tag";

test("Button 暴露可访问名称与键盘焦点样式", () => {
  render(<Button>保存路径</Button>);

  const button = screen.getByRole("button", { name: "保存路径" });
  expect(button).toHaveClass("focus-visible:ring-2");
});

test("Input 将标签和输入控件关联", () => {
  render(<Input label="路径名称" name="name" />);

  expect(screen.getByLabelText("路径名称")).toHaveAttribute("name", "name");
});

test("Dialog 可从按钮打开并使用 Escape 关闭", async () => {
  const user = userEvent.setup();
  render(
    <Dialog>
      <DialogTrigger asChild>
        <Button>打开对话框</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>创建路径</DialogTitle>
        <DialogDescription>填写下一条路的基本信息。</DialogDescription>
      </DialogContent>
    </Dialog>,
  );

  await user.click(screen.getByRole("button", { name: "打开对话框" }));
  expect(screen.getByRole("dialog", { name: "创建路径" })).toBeVisible();

  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "创建路径" })).not.toBeInTheDocument();
});

test("Tag 同时使用文字与隐藏图标表达状态", () => {
  render(
    <Tag icon={CheckCircle2} status="success">
      已完成
    </Tag>,
  );

  const status = screen.getByRole("status");
  expect(status).toHaveTextContent("已完成");
  expect(status.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
});
