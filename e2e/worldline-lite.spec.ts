import { expect, test } from "@playwright/test";

test("Worldline Lite：档案不足、成功推演、失败恢复与会话持久化", async ({
  page,
}) => {
  const email = `phase1-worldline-${Date.now()}@example.com`;
  const pathTitle = "持续创作之径";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("世界线旅人");
  await page.getByRole("button", { name: "开始记录我的路" }).click();
  await page.getByRole("heading", { level: 1, name: /你好/ }).waitFor();

  await page.goto("/worldline");
  await page.getByRole("tab", { name: "短推演" }).click();
  await page.getByRole("button", { name: "开始短推演" }).click();
  await expect(
    page.getByText("先补充一条 Path、人生记录或“此刻的我”，再开始推演。", {
      exact: true,
    }),
  ).toBeVisible();

  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("Path 类型").selectOption("creation");
  await page.getByLabel("最终目标").fill("完成并公开一组真实作品");
  await page.getByLabel("阶段 1 名称").fill("建立创作节奏");
  await page.getByLabel("阶段 2 名称").fill("公开第一组作品");
  await page.getByRole("button", { name: "确认建立 Path" }).click();

  await page.goto("/worldline");
  await page.getByRole("tab", { name: "短推演" }).click();
  await page.getByRole("group", { name: "选择一个预设世界" }).getByRole("radio", { name: /赛博都市/ }).check();
  await page.getByRole("button", { name: "开始短推演" }).click();

  await expect(page.getByRole("heading", { name: "这个世界中的你" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "参考了现实中的" })).toBeVisible();
  await expect(page.getByTestId("worldline-real-references")).toContainText(pathTitle);
  await expect(page.getByTestId("worldline-fiction")).toContainText("虚构推演");

  const role = await page
    .getByRole("heading", { name: "这个世界中的你" })
    .locator("..")
    .locator("p")
    .first()
    .textContent();

  await page.reload();
  await page.getByRole("tab", { name: "短推演" }).click();
  await expect(page.getByText(role ?? "", { exact: true })).toBeVisible();
  await expect(page.getByTestId("worldline-real-references")).toContainText(pathTitle);

  await page.getByRole("button", { name: "再看一条世界线" }).click();
  await page.route("**/api/ai/worldline-lite", async (route) => {
    await route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({
        error: { code: "AI_PROVIDER_ERROR", message: "推演失败，请稍后重试。" },
      }),
    });
  });
  await page.getByRole("button", { name: "开始短推演" }).click();

  await expect(page.getByText("推演失败，请稍后重试。", { exact: true })).toBeVisible();
  await expect(page.getByText(role ?? "", { exact: true })).toBeVisible();
});
