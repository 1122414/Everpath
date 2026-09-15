import { expect, test } from "@playwright/test";

test("阶段资源：只展示白名单资源且失败不阻断 Path 操作", async ({ page }) => {
  const email = `phase2-resources-${Date.now()}@example.com`;
  const pathTitle = "吉他节拍资源之径";
  const trace = "资源接口失败后，我仍然完成了一次真实练习";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("资源实践者");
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

  const panel = page
    .getByRole("heading", { name: "当前阶段学习资源" })
    .locator("xpath=ancestor::section[1]");
  await panel.getByRole("button", { name: "推荐当前阶段资源" }).click();
  const cards = panel.getByRole("article");
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByText(/与当前阶段「稳定节拍」/)).toBeVisible();
  await expect(cards.first().getByText(/建议用法/)).toBeVisible();
  await expect(cards.first().getByRole("link", { name: /打开外部资源/ })).toHaveAttribute("target", "_blank");

  await page.route("**/api/companion/resources", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: { code: "RESOURCE_PROVIDER_ERROR", message: "暂时不可用" } }),
    });
  });
  await panel.getByRole("button", { name: "推荐当前阶段资源" }).click();
  await expect(panel.getByRole("alert")).toContainText("资源推荐暂时不可用，请稍后重试。");

  await expect(page.getByRole("button", { name: "生成下一步行动" })).toBeEnabled();
  const traceSection = page.getByRole("heading", { name: "足迹" }).locator("xpath=ancestor::section[1]");
  await traceSection.getByLabel("记录一条足迹").fill(trace);
  await traceSection.getByRole("button", { name: "保存足迹" }).click();
  await expect(page.getByText(trace)).toBeVisible();
});
