import { expect, test } from "@playwright/test";

test("官方 Path 模板：编辑吉他路线并保留来源版本", async ({ page }) => {
  const email = `phase2-template-${Date.now()}@example.com`;
  const pathTitle = "我的吉他练习之径";
  const firstStage = "我修改过的节拍阶段";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("模板实践者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();

  await page.goto("/paths/new");
  await page.getByText("从已有模板开始", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "三套官方 Path 模板" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "吉他入门：从节拍到完整演奏" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "实战 Web 编程：从需求到上线" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "修正拖延：练习更小的开始" })).toBeVisible();

  await page.getByRole("button", { name: "使用吉他入门：从节拍到完整演奏" }).click();
  await expect(page.getByRole("heading", { name: "编辑官方模板草案" })).toBeVisible();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("Path 类型").selectOption("creation");
  await page.getByLabel("阶段 1 名称").fill(firstStage);
  await page.getByRole("button", { name: "确认建立 Path" }).click();

  await expect(page).toHaveURL(/\/paths$/);
  await expect(page.getByRole("heading", { name: pathTitle })).toBeVisible();
  await expect(page.getByText("Everpath 官方模板 · v1")).toBeVisible();
  await expect(page.getByText("当前阶段：").locator("..")).toContainText(firstStage);

  await page.getByRole("heading", { name: pathTitle }).getByRole("link").click();
  await expect(page.getByText("Everpath 官方模板 · guitar-foundations · v1")).toBeVisible();
  await expect(page.locator("aside").getByRole("heading", { name: firstStage })).toBeVisible();
});
