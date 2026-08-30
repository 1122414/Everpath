import { expect, test } from "@playwright/test";
import { addLifeRecord, openDigitalSelfTab, signUpForDigitalSelf } from "./digital-self-helpers";

test("P3-E2E-03/04 信念版本保留原记录并生成可核对文字关系", async ({ page }) => {
  await signUpForDigitalSelf(page, "p3-belief-relation");
  await addLifeRecord(page, "公开反馈值得认真对待", "belief");
  await openDigitalSelfTab(page, "信念");
  const beliefForm = page.getByRole("button", { name: "建立信念主题" }).locator("xpath=ancestor::form");
  await beliefForm.getByLabel("主题名称").fill("反馈价值");
  await beliefForm.getByLabel("规范主题").fill("反馈价值");
  await beliefForm.getByLabel("此刻的信念").fill("公开反馈值得认真对待");
  await beliefForm.getByLabel("生效日期").fill("2026-08-29");
  await beliefForm.getByRole("button", { name: "建立信念主题" }).click();
  await expect(page.getByText("v1 · 引入 · 2026年8月29日 · 当前")).toBeVisible();
  await openDigitalSelfTab(page, "关系");
  await page.getByRole("button", { name: "生成待核对关系" }).click();
  await expect(page.getByText(/已生成 1 条待核对关系/)).toBeVisible();
  await expect(page.getByRole("button", { name: "确认这条关系" })).toBeVisible();
});
