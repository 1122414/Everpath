import { expect, test } from "@playwright/test";
import { signUpForDigitalSelf } from "./digital-self-helpers";

test("P3-E2E-06/P3-SEC-01 窄屏无横向溢出且键盘焦点可见", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signUpForDigitalSelf(page, "p3-private-responsive");
  await expect(page.getByRole("region", { name: "理解现在，也保留过去" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
  await expect(page.getByText(/\d+%|score|radar|人格诊断/i)).toHaveCount(0);
  await page.screenshot({ path: "test-results/phase-3-now-390.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: "test-results/phase-3-now-1440.png", fullPage: true });
});
