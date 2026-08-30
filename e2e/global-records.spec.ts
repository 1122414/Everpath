import { expect, test, type Page } from "@playwright/test";

async function createPath(page: Page, title: string) {
  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(title);
  await page.getByLabel("最终目标").fill(`${title}的最终目标`);
  await page.getByLabel("阶段 1 名称").fill("开始");
  await page.getByLabel("阶段 2 名称").fill("深入");
  await page.getByRole("button", { name: "确认建立 Path" }).click();
  await expect(page).toHaveURL(/\/paths$/);
}

test("全局记录：创建五类记录并关联零到多条 Path", async ({ page }) => {
  const email = `phase1-records-${Date.now()}@example.com`;
  const pathA = "写作路径";
  const pathB = "探索路径";
  const records = [
    ["trace", "完成了一次真实练习"],
    ["milestone", "搬到新的城市"],
    ["belief", "开始相信长期积累"],
    ["correction", "准备改变熬夜问题"],
    ["achievement", "公开发布第一篇作品"],
  ] as const;

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("记录者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await expect(page).toHaveURL(/\/now$/);
  await createPath(page, pathA);
  await createPath(page, pathB);

  for (const [index, [type, content]] of records.entries()) {
    await page.getByRole("button", { name: "+ 记录" }).click();
    await page.getByLabel("记录类型").selectOption(type);
    await page.getByRole("textbox", { name: "发生了什么？" }).fill(content);
    if (index === 4) {
      await page.getByRole("checkbox", { name: pathA }).check();
      await page.getByRole("checkbox", { name: pathB }).check();
    }
    await page.getByRole("button", { name: "保存记录" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  }

  await page.getByRole("button", { name: "+ 记录" }).click();
  for (const [, content] of records) {
    await expect(page.getByText(content)).toBeVisible();
  }
  const achievementCard = page.getByText("公开发布第一篇作品").locator("..");
  await expect(achievementCard.getByText(pathA)).toBeVisible();
  await expect(achievementCard.getByText(pathB)).toBeVisible();
  await expect(page.getByText("未关联 Path").first()).toBeVisible();
});
