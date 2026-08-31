import { expect, test } from "@playwright/test";

test("此刻的我：空状态与真实变化聚合", async ({ page }) => {
  const email = `phase1-home-${Date.now()}@example.com`;
  const pathTitle = "稳定行动之径";
  const trace = "完成了第一次连续行动";
  const reason = "我已经形成连续行动的节奏";
  const belief = "我开始相信微小行动会长期积累";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("此刻记录者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await expect(page).toHaveURL(/\/now$/);

  await expect(page.getByText("还没有正在走的 Path")).toBeVisible();
  await expect(page.getByText("最近还没有留下变化。")).toBeVisible();

  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("最终目标").fill("建立可持续的行动方式");
  await page.getByLabel("阶段 1 名称").fill("开始行动");
  await page.getByLabel("阶段 2 名称").fill("稳定行动");
  await page.getByRole("button", { name: "确认建立 Path" }).click();
  await page.getByRole("heading", { name: pathTitle }).getByRole("link").click();
  await page.getByLabel("记录一条足迹").fill(trace);
  await page.getByRole("button", { name: "保存足迹" }).click();
  await page.getByRole("button", { name: "我认为可以进境" }).click();
  await page.getByLabel("我认为可以进境，因为").fill(reason);
  await page.getByRole("button", { name: "确认进境" }).click();

  await page.getByRole("button", { name: "+ 记录" }).click();
  await page.getByLabel("记录类型").selectOption("belief");
  await page.getByRole("textbox", { name: "发生了什么？" }).fill(belief);
  await page.getByRole("button", { name: "保存记录" }).click();
  await page.goto("/now");

  await expect(page.getByRole("heading", { name: pathTitle })).toBeVisible();
  await expect(page.getByText("当前阶段：稳定行动")).toBeVisible();
  const recentChanges = page.getByRole("region", { name: "最近变化" });
  await expect(recentChanges.getByRole("listitem")).toHaveCount(2);
  const recentText = await recentChanges.innerText();
  expect([trace, reason, belief].filter((change) => recentText.includes(change))).toHaveLength(2);
  await expect(page.getByText(/Demo/i)).toHaveCount(0);
  await expect(page.getByText(/\d+%/)).toHaveCount(0);
});
