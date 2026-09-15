import { expect, test, type Page } from "@playwright/test";

async function createAndOpenPath(page: Page, title: string, goal: string) {
  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(title);
  await page.getByLabel("最终目标").fill(goal);
  await page.getByLabel("阶段 1 名称").fill("建立基线");
  await page.getByLabel("阶段 2 名称").fill("独立验证");
  await page.getByRole("button", { name: "确认建立 Path" }).click();
  await page.getByRole("heading", { name: title }).getByRole("link").click();
  await page.getByText("伴行 · 下一步与路线调整", { exact: true }).click();
}

async function generateRouteDraft(page: Page) {
  const planner = page
    .getByRole("heading", { name: "重新规划这条路" })
    .locator("xpath=ancestor::section[1]");
  await planner.getByLabel("我现在的水平").fill("已经完成少量基础练习");
  await planner.getByLabel("每周可投入分钟数").fill("360");
  await planner.getByLabel("已有相关经验").fill("有一份可以继续改进的练习记录");
  await planner.getByRole("button", { name: "生成新路线草案" }).click();
  await expect(page.getByRole("heading", { name: "编辑路线草案" })).toBeVisible();
}

test("AI 路线规划：三个领域生成不同草案，编辑确认后保留前后版本", async ({ page }) => {
  const email = `phase2-route-planning-${Date.now()}@example.com`;

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("路线规划者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();

  await createAndOpenPath(page, "吉他演奏之径", "完整演奏三首歌");
  await generateRouteDraft(page);
  const firstStage = page.getByLabel("规划阶段 1 名称");
  await expect(firstStage).toHaveValue("稳定节拍");
  await firstStage.fill("稳定节拍（已编辑）");
  await page.getByRole("button", { name: "确认并更新路线" }).click();
  const route = page
    .getByRole("heading", { name: "完整阶段路线" })
    .locator("xpath=ancestor::section[1]");
  await expect(route.getByRole("heading", { name: /稳定节拍（已编辑）/ })).toBeVisible();
  await expect(page.getByText("版本 1 · AI 路线规划")).toBeVisible();
  await expect(page.getByText("版本 2 · AI 路线规划")).toBeVisible();

  await createAndOpenPath(page, "Web 编程之径", "独立交付一个 Web 应用");
  await generateRouteDraft(page);
  await expect(page.getByLabel("规划阶段 1 名称")).toHaveValue("问题拆解");
  await page.getByRole("button", { name: "保留原路线" }).click();

  await createAndOpenPath(page, "修正拖延之径", "降低开始重要事情的阻力");
  await generateRouteDraft(page);
  await expect(page.getByLabel("规划阶段 1 名称")).toHaveValue("观察启动阻力");
  await page.getByRole("button", { name: "保留原路线" }).click();
});
