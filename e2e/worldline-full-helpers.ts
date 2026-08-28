import { expect, type Page } from "@playwright/test";

import { addProfileFact, signUpForDigitalSelf } from "./digital-self-helpers";

export async function prepareWorldlineProfile(page: Page, prefix: string) {
  await signUpForDigitalSelf(page, prefix);
  await addProfileFact(page, "我擅长把复杂问题拆成可执行步骤", "结构化解决问题", "skill");
  await addProfileFact(page, "我在时间紧张时容易仓促决定", "高压决策", "correction");
}

export async function launchWorldline(page: Page, title: string, template: "魔法文明" | "赛博都市" | "中世纪城邦" = "魔法文明") {
  await page.goto("/worldline");
  await page.getByRole("group", { name: "选择版本化世界规则" }).getByRole("radio", { name: new RegExp(template) }).check();
  const confirmations = page.getByRole("button", { name: /^确认映射：/ });
  const confirmationCount = await confirmations.count();
  for (let index = 0; index < confirmationCount; index += 1) await confirmations.nth(index).click();
  await page.getByLabel("世界线名称").fill(title);
  await page.getByRole("button", { name: "开启 Worldline" }).click();
  await expect(page.getByRole("status")).toContainText("世界线已开启");
  await page.reload();
  await expect(page.getByRole("heading", { name: "这轮发生了什么" })).toBeVisible();
  await expect(page.getByText("真实档案 · 只读")).toBeVisible();
  await expect(page.getByText("虚构世界状态")).toBeVisible();
}
