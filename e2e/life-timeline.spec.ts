import { expect, test, type Page } from "@playwright/test";

async function addRecord(page: Page, type: string, content: string, date: string) {
  await page.getByRole("button", { name: "+ 记录" }).click();
  await page.getByLabel("记录类型").selectOption(type);
  await page.getByRole("textbox", { name: "发生了什么？" }).fill(content);
  await page.getByLabel("发生日期").fill(date);
  await page.getByRole("button", { name: "保存记录" }).click();
}

test("人生时间轴：稳定排序并按类型筛选", async ({ page }) => {
  const email = `phase1-life-${Date.now()}@example.com`;
  const milestone = "完成一次重要迁居";
  const belief = "重新理解长期积累";
  const correction = "开始修正熬夜问题";
  const achievement = "完成第一项公开作品";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("时间记录者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await expect(page).toHaveURL(/\/now$/);

  await addRecord(page, "milestone", milestone, "2025-12-31");
  await addRecord(page, "belief", belief, "2026-01-02");
  await addRecord(page, "correction", correction, "2026-01-01");
  await addRecord(page, "achievement", achievement, "2025-11-01");

  await page.goto("/life");
  await expect(page.getByRole("heading", { name: "2026", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "2025", exact: true })).toBeVisible();
  const items = page.locator("ol article");
  await expect(items.nth(0)).toContainText(belief);
  await expect(items.nth(1)).toContainText(correction);

  await page.getByRole("link", { name: "信念" }).click();
  await expect(page.getByText(belief)).toBeVisible();
  await expect(page.getByText(milestone)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "信念" })).toHaveAttribute("aria-current", "page");
});
