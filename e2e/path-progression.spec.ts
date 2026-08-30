import { expect, test } from "@playwright/test";

test("足迹与进境：用真实证据进入下一阶段并保留历史", async ({ page }) => {
  const email = `phase1-progression-${Date.now()}@example.com`;
  const pathTitle = "持续练习之径";
  const trace = "完成了第一次连续七天练习";
  const reason = "我已经建立稳定节奏，并完成了连续练习";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("练习者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await expect(page).toHaveURL(/\/now$/);

  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("最终目标").fill("形成长期稳定的练习能力");
  await page.getByLabel("阶段 1 名称").fill("开始练习");
  await page.getByLabel("阶段 2 名称").fill("稳定练习");
  await page.getByRole("button", { name: "确认建立 Path" }).click();
  await page.getByRole("heading", { name: pathTitle }).getByRole("link").click();

  await page.getByLabel("记录一条足迹").fill(trace);
  await page.getByRole("button", { name: "保存足迹" }).click();
  await expect(page.getByText(trace)).toBeVisible();

  await page.getByRole("button", { name: "我认为可以进境" }).click();
  await page.getByLabel("我认为可以进境，因为").fill(reason);
  await page.getByLabel(trace).check();
  await page.getByRole("button", { name: "确认进境" }).click();

  await expect(page.locator("aside").getByRole("heading", { name: "稳定练习" })).toBeVisible();
  await page.reload();
  await expect(page.locator("aside").getByRole("heading", { name: "稳定练习" })).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
  await expect(page.getByText(/\d+%/)).toHaveCount(0);
});
