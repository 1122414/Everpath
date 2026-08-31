import { expect, test } from "@playwright/test";
import { addProfileFact, openDigitalSelfTab, signUpForDigitalSelf } from "./digital-self-helpers";

test("P3-E2E-02 当前与真实历史版本可比较且不显示分数", async ({ page }) => {
  await signUpForDigitalSelf(page, "p3-history");
  await addProfileFact(page, "我正在建立稳定表达节奏", "表达节奏");
  await openDigitalSelfTab(page, "历史");
  const history = page.getByRole("heading", { name: "档案历史" }).locator("xpath=ancestor::section");
  await expect(history.getByLabel("选择历史版本")).toBeVisible();
  await expect(history.getByRole("heading", { name: "新增" })).toBeVisible();
  await expect(history.getByText("我正在建立稳定表达节奏", { exact: true })).toBeVisible();
  await expect(history.getByText(/\d+%|score|radar/i)).toHaveCount(0);
});
