import type { Page } from "@playwright/test";

export async function signUpForDigitalSelf(page: Page, prefix: string) {
  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(`${prefix}-${Date.now()}@example.com`);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("数字自我记录者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await page.getByRole("heading", { level: 1, name: /你好/ }).waitFor();
}

export async function openDigitalSelfTab(page: Page, name: "档案" | "历史" | "信念" | "关系" | "问答") {
  await page.getByRole("tab", { name, exact: true }).click();
}

export async function addLifeRecord(page: Page, content: string, type = "trace") {
  await page.getByRole("button", { name: "+ 记录" }).click();
  await page.getByLabel("记录类型").selectOption(type);
  await page.getByRole("textbox", { name: "发生了什么？" }).fill(content);
  await page.getByRole("button", { name: "保存记录" }).click();
}

export async function addProfileFact(page: Page, statement: string, topic: string, category = "preference") {
  await openDigitalSelfTab(page, "档案");
  const form = page.getByRole("button", { name: "添加用户事实" }).locator("xpath=ancestor::form");
  await form.getByLabel("类别").selectOption(category);
  await form.getByLabel("生效日期").fill("2026-08-29");
  await form.getByLabel("事实陈述").fill(statement);
  await form.getByLabel("主题").fill(topic);
  await form.getByRole("button", { name: "添加用户事实" }).click();
  await page.getByText(statement, { exact: true }).first().waitFor();
}
