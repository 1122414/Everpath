import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  deletePersonalOpenAiCredential,
  savePersonalOpenAiCredential,
  type PersonalOpenAiCredentialStatus,
} from "./actions";
import { PersonalOpenAiKeyForm } from "./personal-openai-key-form";

vi.mock("./actions", () => ({
  deletePersonalOpenAiCredential: vi.fn(),
  savePersonalOpenAiCredential: vi.fn(),
}));

const unconfiguredStatus: PersonalOpenAiCredentialStatus = {
  configured: false,
  keyHint: null,
  validatedAt: null,
  fallbackAvailable: true,
};

const configuredStatus: PersonalOpenAiCredentialStatus = {
  configured: true,
  keyHint: "1234",
  validatedAt: "2026-08-31T00:00:00.000Z",
  fallbackAvailable: true,
};

describe("PersonalOpenAiKeyForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("未配置时提供不会回显的密码输入与验证保存动作", () => {
    render(<PersonalOpenAiKeyForm initialStatus={unconfiguredStatus} />);

    expect(screen.getByLabelText("OpenAI API Key")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "验证并保存" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "删除个人 Key" })).not.toBeInTheDocument();
  });

  it("已配置状态只显示末四位并打开删除确认", async () => {
    const user = userEvent.setup();
    render(<PersonalOpenAiKeyForm initialStatus={configuredStatus} />);

    expect(screen.getByText(/••••1234/)).toBeVisible();
    expect(screen.queryByDisplayValue(/secret/iu)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "删除个人 Key" }));

    expect(screen.getByRole("dialog", { name: "删除个人 Key？" })).toBeVisible();
    expect(screen.getByRole("button", { name: "确认删除" })).toBeVisible();
  });

  it("保存成功后清空输入并只更新公开状态", async () => {
    const user = userEvent.setup();
    vi.mocked(savePersonalOpenAiCredential).mockResolvedValue({
      ok: true,
      message: "个人 Key 已验证并安全保存。",
      status: configuredStatus,
    });
    render(<PersonalOpenAiKeyForm initialStatus={unconfiguredStatus} />);

    const input = screen.getByLabelText("OpenAI API Key");
    await user.type(input, "sk-user-secret-for-test");
    await user.click(screen.getByRole("button", { name: "验证并保存" }));

    expect(await screen.findByText("个人 Key 已验证并安全保存。")).toBeVisible();
    expect(input).toHaveValue("");
    expect(screen.getByText(/••••1234/)).toBeVisible();
    expect(document.body.textContent).not.toContain("sk-user-secret-for-test");
  });

  it("保存失败时保留输入并显示安全错误", async () => {
    const user = userEvent.setup();
    vi.mocked(savePersonalOpenAiCredential).mockResolvedValue({
      ok: false,
      message: "这个 API Key 无效或没有访问权限。",
    });
    render(<PersonalOpenAiKeyForm initialStatus={unconfiguredStatus} />);

    const input = screen.getByLabelText("OpenAI API Key");
    await user.type(input, "sk-user-secret-for-test");
    await user.click(screen.getByRole("button", { name: "验证并保存" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "这个 API Key 无效或没有访问权限。",
    );
    expect(input).toHaveValue("sk-user-secret-for-test");
  });

  it("确认删除后切换到服务器回退状态", async () => {
    const user = userEvent.setup();
    vi.mocked(deletePersonalOpenAiCredential).mockResolvedValue({
      ok: true,
      message: "个人 Key 已删除，将使用服务器默认配置。",
      status: unconfiguredStatus,
    });
    render(<PersonalOpenAiKeyForm initialStatus={configuredStatus} />);

    await user.click(screen.getByRole("button", { name: "删除个人 Key" }));
    await user.click(screen.getByRole("button", { name: "确认删除" }));

    expect(await screen.findByText("个人 Key 已删除，将使用服务器默认配置。")).toBeVisible();
    expect(screen.queryByText(/••••1234/)).not.toBeInTheDocument();
    expect(screen.getByText("服务器默认配置可用")).toBeVisible();
  });
});
