import { expect, test } from "@playwright/test";

test("Phase 0 首页可访问", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /万径 Everpath/i }),
  ).toBeVisible();
  await expect(page.getByText(/Phase 0 已就绪/i)).toBeVisible();
});
