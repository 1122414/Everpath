import { expect, test } from "@playwright/test";

test("下一步行动：按时间调整密度并把真实行动保存为足迹", async ({ page }) => {
  const email = `phase2-actions-${Date.now()}@example.com`;
  const pathTitle = "吉他节拍练习之径";
  const actualTrace = "我实际练习了十五分钟，并在第八小节中断后重新开始";

  await page.goto("/signup");
  await page.getByLabel("邮箱").fill(email);
  await page.getByLabel("密码").fill("everpath-local-password");
  await page.getByRole("button", { name: "创建账号" }).click();
  await page.getByLabel("昵称").fill("行动实践者");
  await page.getByRole("button", { name: "开始记录我的路" }).click();

  await page.goto("/paths/new");
  await page.getByRole("button", { name: "直接手动建立" }).click();
  await page.getByLabel("Path 名称").fill(pathTitle);
  await page.getByLabel("最终目标").fill("完整演奏一首喜欢的歌");
  await page.getByLabel("阶段 1 名称").fill("稳定节拍");
  await page.getByLabel("阶段说明（可选）").first().fill("用节拍器练习稳定节奏");
  await page.getByLabel("我如何知道可以进境（可选）").first().fill("保存一次可回听录音");
  await page.getByLabel("阶段 2 名称").fill("完整演奏");
  await page.getByRole("button", { name: "确认建立 Path" }).click();
  await page.getByRole("heading", { name: pathTitle }).getByRole("link").click();
  await page.getByText("伴行 · 下一步与路线调整", { exact: true }).click();

  const panel = page
    .getByRole("heading", { name: "按这次可用时间想下一步" })
    .locator("xpath=ancestor::section[1]");
  await expect(panel.getByText(/不会自动标记完成或进境/)).toBeVisible();

  await panel.getByLabel("这次可以投入多少分钟").fill("45");
  await panel.getByRole("button", { name: "生成下一步行动" }).click();
  await expect(panel.getByRole("article")).toHaveCount(2);

  await panel.getByRole("button", { name: "记录这次行动" }).first().click();
  await panel.getByLabel("记录一条足迹").fill(actualTrace);
  await panel.getByRole("button", { name: "保存足迹" }).click();
  await expect(page.getByText(actualTrace)).toBeVisible();
  await expect(panel.getByText("已完成")).toHaveCount(0);

  await panel.getByLabel("这次可以投入多少分钟").fill("15");
  await panel.getByRole("button", { name: "生成下一步行动" }).click();
  await expect(panel.getByRole("article")).toHaveCount(1);

  await panel.getByLabel("这次可以投入多少分钟").fill("90");
  await panel.getByRole("button", { name: "生成下一步行动" }).click();
  await expect(panel.getByRole("article")).toHaveCount(3);
});
