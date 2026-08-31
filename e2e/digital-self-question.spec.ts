import { expect, test } from "@playwright/test";
import { addLifeRecord, openDigitalSelfTab, signUpForDigitalSelf } from "./digital-self-helpers";

test("P3-E2E-05/P3-AI-01 有证据问答打开真实来源", async ({ page }) => {
  await signUpForDigitalSelf(page, "p3-question");
  await addLifeRecord(page, "第一次公开表达完成了清晰开场");
  await openDigitalSelfTab(page, "问答");
  await page.getByLabel("问 Digital Self").fill("我的表达怎么变化？");
  await page.getByRole("button", { name: "依据我的记录回答" }).click();
  await expect(page.getByText("可从按时间排列的真实记录中看到变化。")).toBeVisible();
  await expect(page.getByRole("link", { name: "证据：第一次公开表达完成了清晰开场" })).toBeVisible();
  await expect(page.getByText("不确定性：高")).toBeVisible();
});
