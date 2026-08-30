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
  await expect(page).toHaveURL(/\/now$/);

  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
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

  await page.getByText("管理", { exact: true }).click();
  await page.getByRole("button", { name: `暂停 ${pathTitle}` }).click();
  await page.getByRole("button", { name: "暂停 1" }).click();
  await page.getByText("管理", { exact: true }).click();
  await expect(page.getByRole("button", { name: `继续 ${pathTitle}` })).toBeVisible();
});

test("AI 路径草案：编辑草案后创建 Path", async ({ page }) => {
  const email = `phase1-ai-draft-${Date.now()}@example.com`;
  const pathTitle = "AI 辅助的短篇之径";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("草案编辑者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await expect(page).toHaveURL(/\/now$/);

  await page.goto("/paths/new");
  await page
    .getByLabel("你想沿着这条路抵达哪里？")
    .fill("完成并公开一组短篇作品");
  await page.getByLabel("你现在在哪个位置？（可选）").fill("已经能完成千字短篇");
  await page.getByLabel("你每周愿意投入多少时间？（可选）").fill("每周四小时");
  await page.getByRole("button", { name: "生成 Path 草案" }).click();

  await expect(page.getByRole("heading", { name: "编辑 Path 草案" })).toBeVisible();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("Path 类型").selectOption("creation");
  await page.getByLabel("阶段 1 名称").fill("建立可持续写作节奏");
  await page.getByRole("button", { name: "将阶段 3 上移" }).click();
  await expect(page.getByLabel("阶段 2 名称")).toHaveValue("独立验证");
  await page.getByRole("button", { name: "确认建立 Path" }).click();

  await expect(page).toHaveURL(/\/paths$/);
  await expect(page.getByRole("heading", { name: pathTitle })).toBeVisible();
  await expect(page.getByText("当前阶段：").locator("..")).toContainText(
    "建立可持续写作节奏",
  );
});

test("AI 路径草案：Provider 失败后不产生损坏数据并可手动创建", async ({
  page,
}) => {
  const email = `phase1-ai-failure-${Date.now()}@example.com`;
  const goal = "练习稳定的公开表达";
  const manualTitle = "公开表达之径";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("手动建径者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await expect(page).toHaveURL(/\/now$/);

  await page.route("**/api/ai/path-draft", async (route) => {
    await route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({
        error: {
          code: "AI_PROVIDER_ERROR",
          message: "草案生成失败了。你可以重试，或继续手动建立。",
        },
      }),
    });
  });

  await page.goto("/paths/new");
  await page.getByLabel("你想沿着这条路抵达哪里？").fill(goal);
  await page.getByRole("button", { name: "生成 Path 草案" }).click();

  await expect(page.getByRole("heading", { name: "手动建立 Path" })).toBeVisible();
  await expect(page.getByLabel("最终目标")).toHaveValue(goal);
  await page.getByLabel("Path 名称").fill(manualTitle);
  await page.getByLabel("阶段 1 名称").fill("每周分享一次");
  await page.getByLabel("阶段 2 名称").fill("完成一次公开演讲");
  await page.getByRole("button", { name: "确认建立 Path" }).click();

  await expect(page).toHaveURL(/\/paths$/);
  await expect(page.getByRole("heading", { name: manualTitle })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(1);
});
