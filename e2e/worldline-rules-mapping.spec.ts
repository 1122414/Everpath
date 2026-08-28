import { expect, test } from "@playwright/test";

import { addProfileFact } from "./digital-self-helpers";
import { launchWorldline, prepareWorldlineProfile } from "./worldline-full-helpers";

test("完整 Worldline：两套版本化规则、真实映射与跨快照对比", async ({ page }) => {
  await prepareWorldlineProfile(page, "p4-rules-mapping");
  await launchWorldline(page, "符文学院之路", "魔法文明");

  await expect(page.getByText("来源：我擅长把复杂问题拆成可执行步骤", { exact: true })).toBeVisible();
  await expect(page.getByText("来源：我在时间紧张时容易仓促决定", { exact: true })).toBeVisible();
  await expect(page.getByText("资源紧张时：我在时间紧张时容易仓促决定", { exact: true })).toBeVisible();

  await page.goto("/now");
  await addProfileFact(page, "我开始持续记录每周复盘", "复盘节奏", "achievement");
  await page.goto("/worldline");
  await page.getByRole("button", { name: "开启新世界线" }).click();
  await page.getByRole("group", { name: "选择版本化世界规则" }).getByRole("radio", { name: /赛博都市/ }).check();
  const confirmations = page.getByRole("button", { name: /^确认映射：/ });
  const confirmationCount = await confirmations.count();
  for (let index = 0; index < confirmationCount; index += 1) await confirmations.nth(index).click();
  await page.getByLabel("世界线名称").fill("赛博复盘之路");
  await page.getByRole("button", { name: "开启 Worldline" }).click();
  await expect(page.getByRole("status")).toContainText("世界线已开启");
  await page.reload();

  await expect(page.getByLabel("当前 Worldline")).toHaveValue(/.+/);
  const comparisonValue = await page.getByLabel("对比对象").locator("option").filter({ hasText: "符文学院之路" }).getAttribute("value");
  expect(comparisonValue).toBeTruthy();
  await page.getByLabel("对比对象").selectOption(comparisonValue!);
  await expect(page.getByRole("heading", { name: "结构化对比" })).toBeVisible();
  await expect(page.getByText(/技术水平/)).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/总分|赢家|XP/);
});
