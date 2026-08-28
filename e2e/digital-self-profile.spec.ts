import { expect, test } from "@playwright/test";
import { addProfileFact, signUpForDigitalSelf } from "./digital-self-helpers";

test("P3-E2E-01 可审阅档案明确展示用户事实分类与来源", async ({ page }) => {
  await signUpForDigitalSelf(page, "p3-profile");
  await addProfileFact(page, "我偏好先实践再复盘", "实践偏好");
  const profile = page.getByRole("heading", { name: "档案条目" }).locator("xpath=ancestor::section");
  await expect(profile.getByText("我偏好先实践再复盘", { exact: true })).toBeVisible();
  await expect(profile.getByText("用户事实", { exact: true })).toBeVisible();
  await expect(profile.getByText("来源：用户主动声明", { exact: true })).toBeVisible();
});
