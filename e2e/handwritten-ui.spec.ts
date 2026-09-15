import { expect, test } from "@playwright/test";

// Only public pages and rejected empty form submissions; never create remote test users.
for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`手写界面只读检查 ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "记录你走过的路，也找到下一条路。" })).toBeVisible();
    await expect(page.getByRole("link", { name: "开始我的万径" })).toHaveAttribute("href", "/signup");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByText("了解万径如何工作", { exact: true }).click();
    await expect(page.getByRole("heading", { name: "Worldline Lite", exact: true })).toBeVisible();
    await page.goto("/login");
    await page.getByRole("button", { name: "登录", exact: true }).click();
    await expect(page.getByText("请输入有效的邮箱地址", { exact: true })).toBeVisible();
    await expect(page.getByText("请输入密码", { exact: true })).toBeVisible();
    await expect(page.getByLabel("邮箱", { exact: true })).toHaveCSS("border-color", "rgb(163, 63, 63)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
