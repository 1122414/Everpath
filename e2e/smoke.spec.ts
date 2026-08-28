import { expect, test } from "@playwright/test";

test("Phase 0 首页可访问", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /万径 Everpath/i }),
  ).toBeVisible();
  await expect(page.getByText(/Phase 0 已就绪/i)).toBeVisible();
});

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
]) {
  test(`组件基线在 ${viewport.name} 无横向溢出`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/dev/components");

    await expect(page.getByRole("heading", { name: "组件基线" })).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.keyboard.press("Tab");
    const primaryButton = page.getByRole("button", { name: "主要操作" });
    await expect(primaryButton).toBeFocused();
    await expect(primaryButton).toHaveCSS("outline-style", "none");
    expect(await primaryButton.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe("none");
  });
}
