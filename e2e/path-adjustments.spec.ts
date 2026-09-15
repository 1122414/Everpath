import { expect, test } from "@playwright/test";

test("路线调整：重复阻力可拒绝不改路线，也可接受并保留版本", async ({ page }) => {
  const email = `phase2-adjustments-${Date.now()}@example.com`;
  const pathTitle = "吉他难点恢复之径";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("路线实践者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();

  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("最终目标").fill("完整演奏一首喜欢的歌");
  await page.getByLabel("阶段 1 名称").fill("稳定节拍");
  await page.getByLabel("阶段说明（可选）").first().fill("用节拍器建立稳定节奏");
  await page.getByLabel("阶段 2 名称").fill("完整演奏");
  await page.getByRole("button", { name: "确认建立 Path" }).click();
  await page.getByRole("heading", { name: pathTitle }).getByRole("link").click();
  await page.getByText("伴行 · 下一步与路线调整", { exact: true }).click();

  const route = page
    .getByRole("heading", { name: "完整阶段路线" })
    .locator("xpath=ancestor::section[1]");
  const traces = page
    .getByRole("heading", { name: "足迹" })
    .locator("xpath=ancestor::section[1]");

  await traces.getByLabel("记录一条足迹").fill("这个小节太难，做不出来");
  await traces.getByRole("button", { name: "保存足迹" }).click();
  await expect(traces.getByText("这个小节太难，做不出来")).toBeVisible();
  await expect(page.getByRole("heading", { name: "近期多次出现同类难度阻力" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "生成路线调整提案" })).toHaveCount(0);
  await page.reload();
  await page.getByText("伴行 · 下一步与路线调整", { exact: true }).click();

  await traces.getByLabel("记录一条足迹").fill("今天又卡在同一小节");
  await traces.getByRole("button", { name: "保存足迹" }).click();
  await expect(traces.getByText("今天又卡在同一小节")).toBeVisible();
  await expect(page.getByRole("heading", { name: "近期多次出现同类难度阻力" })).toBeVisible();
  await expect(page.getByText("不代表能力、人格或长期状态")).toBeVisible();

  await page.getByRole("button", { name: "生成路线调整提案" }).click();
  await expect(page.getByRole("heading", { name: "路线调整草案" })).toBeVisible();
  await expect(page.getByText("新增：聚焦练习：稳定节拍")).toBeVisible();
  await expect(route.getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "暂不采用" }).click();
  await expect(page.getByText("已拒绝 · 路线未改变")).toBeVisible();
  await expect(route.getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "生成路线调整提案" }).click();
  await expect(page.getByRole("heading", { name: "路线调整草案" })).toBeVisible();
  await page.getByRole("button", { name: "接受并更新路线" }).click();

  await expect(route.getByRole("listitem")).toHaveCount(3);
  await expect(route.getByRole("heading", { name: /聚焦练习：稳定节拍/ })).toBeVisible();
  await expect(page.getByText("已接受 · 版本 2")).toBeVisible();
  await expect(page.getByText("版本 1 · 路线调整")).toBeVisible();
  await expect(page.getByText("版本 2 · 路线调整")).toBeVisible();
});
