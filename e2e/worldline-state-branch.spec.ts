import { expect, test } from "@playwright/test";

import { launchWorldline, prepareWorldlineProfile } from "./worldline-full-helpers";

test("完整 Worldline：多轮重载、失败恢复与分支独立", async ({ page }) => {
  await prepareWorldlineProfile(page, "p4-state-branch");
  await launchWorldline(page, "多轮符文路");

  await page.route("**/api/worldline/turn", async (route) => {
    await route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ error: { message: "世界线已在其他页面推进，请刷新后重试。" } }) });
  }, { times: 1 });
  await page.getByRole("button", { name: /^研究受控符文/ }).click();
  await expect(page.getByText("世界线已在其他页面推进，请刷新后重试。", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /^研究受控符文/ }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await page.reload();
  await expect(page.getByText("第 1 轮", { exact: false })).toBeVisible();

  await page.getByLabel("新分支名称").fill("谨慎协作分支");
  await page.getByRole("button", { name: "从当前节点建立分支" }).click();
  await expect(page.getByRole("status")).toContainText("分支已建立");
  await page.reload();
  const branches = page.getByRole("treeitem");
  await expect(branches).toHaveCount(2);
  await branches.filter({ hasText: "谨慎协作分支" }).getByRole("button").click();
  await page.getByRole("button", { name: /^加入公会协作/ }).click();
  await expect(page.getByText("第 2 轮", { exact: false })).toBeVisible();
  await branches.filter({ hasText: "原始世界线" }).getByRole("button").click();
  await expect(page.getByText("第 1 轮", { exact: false })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("treeitem")).toHaveCount(2);
});
