import { expect, test } from "@playwright/test";

import {
  expectNoHorizontalOverflow,
  signUpForPlatform,
} from "./platform-helpers";

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const) {
  test(`个人 AI 设置：${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await signUpForPlatform(page, `personal-ai-${viewport.name}`);

    const settingsLink = page.getByRole("link", { name: "设置" });
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();

    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { level: 1, name: "设置" })).toBeVisible();
    await expect(settingsLink).toHaveAttribute("aria-current", "page");

    const apiKeyInput = page.getByLabel("OpenAI API Key");
    await expect(apiKeyInput).toHaveAttribute("type", "password");
    await expect(apiKeyInput).toHaveAttribute("autocomplete", "off");
    await expect(apiKeyInput).toHaveValue("");
    await expectNoHorizontalOverflow(page);

    if (viewport.name === "mobile") {
      for (const button of [
        page.getByRole("button", { name: "+ 记录", exact: true }),
        page.getByRole("button", { name: "退出", exact: true }),
      ]) {
        const textLines = await button.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return new Set(
            Array.from(range.getClientRects()).map((rect) => Math.round(rect.top)),
          ).size;
        });
        expect(textLines).toBe(1);
      }
    } else {
      const dimensions = await page.evaluate(() => ({
        viewportHeight: window.innerHeight,
        documentHeight: document.documentElement.scrollHeight,
      }));
      expect(
        dimensions.documentHeight - dimensions.viewportHeight,
        JSON.stringify(dimensions),
      ).toBeLessThanOrEqual(1);
    }

    await page.screenshot({
      path: testInfo.outputPath(`${viewport.name}-settings.png`),
      fullPage: false,
    });
  });
}
