import { expect, test } from "@playwright/test";

test("建立第一条路径：编辑阶段顺序并暂停", async ({ page }) => {
  const email = `phase1-path-${Date.now()}@example.com`;
  const pathTitle = "持续写作之径";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("写作者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();

  await page.goto("/paths/new");
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("Path 类型").selectOption("creation");
  await page.getByLabel("最终目标").fill("完成并公开一组短篇作品");
  await page.getByLabel("阶段 1 名称").fill("建立写作节奏");
  await page.getByLabel("阶段 2 名称").fill("完成第一篇作品");
  await page.getByRole("button", { name: "添加阶段" }).click();
  await page.getByLabel("阶段 3 名称").fill("持续公开发布");
  await page.getByRole("button", { name: "将阶段 3 上移" }).click();
  await expect(page.getByLabel("阶段 2 名称")).toHaveValue("持续公开发布");

  await page.getByRole("button", { name: "确认建立 Path" }).click();

  await expect(page).toHaveURL(/\/paths$/);
  await expect(page.getByRole("heading", { name: pathTitle })).toBeVisible();
  await expect(page.getByText("当前阶段：").locator("..")).toContainText("建立写作节奏");
  await expect(page.getByText(/\d+%/)).toHaveCount(0);

  await page.getByRole("button", { name: `暂停 ${pathTitle}` }).click();
  await expect(page.getByRole("button", { name: `继续 ${pathTitle}` })).toBeVisible();
});
