import { expect, test } from "@playwright/test";

test("注册与基础档案：可跳过可选字段并重新登录", async ({ page }) => {
  const email = `phase1-auth-${Date.now()}@example.com`;
  const password = "everpath-local-password";
  const nickname = "行路人";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill(password);
  await page.getByRole("button", { name: "创建账号" }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByLabel("昵称").fill(nickname);
  await page.getByRole("button", { name: "开始记录我的路" }).click();

  await expect(page).toHaveURL(/\/now$/);
  await expect(page.getByRole("heading", { name: `你好，${nickname}` })).toBeVisible();

  await page.getByRole("button", { name: "退出" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/login");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill(password);
  await page.getByRole("button", { name: "登录" }).click();

  await expect(page).toHaveURL(/\/now$/);
  await expect(page.getByRole("heading", { name: `你好，${nickname}` })).toBeVisible();
});
