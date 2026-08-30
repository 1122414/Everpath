import { expect, test, type Page } from "@playwright/test";

import { signUpForPlatform } from "./platform-helpers";

const routes = [
  { path: "/now", heading: /你好/ },
  { path: "/paths", heading: "我的路径" },
  { path: "/life", heading: "人生时间轴" },
  { path: "/worldline", heading: "世界线" },
  { path: "/platform", heading: "万径" },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

async function expectNamedInteractions(page: Page) {
  const unnamed = await page.evaluate(() => Array.from(
    document.querySelectorAll<HTMLElement>("a,button,input,select,textarea"),
  ).filter((element) => {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const explicitLabel = element.id ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`) : null;
    return !(
      element.textContent?.trim()
      || element.getAttribute("aria-label")?.trim()
      || element.getAttribute("aria-labelledby")?.trim()
      || explicitLabel?.textContent?.trim()
      || element.closest("label")?.textContent?.trim()
      || element.getAttribute("title")?.trim()
    );
  }).map((element) => element.outerHTML.slice(0, 180)));

  expect(unnamed).toEqual([]);
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const) {
  test(`一屏应用：${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await signUpForPlatform(page, `single-screen-${viewport.name}`);

    for (const route of routes) {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectNamedInteractions(page);
      const appNavigation = page.getByRole("navigation", {
        name: viewport.name === "desktop" ? "主导航" : "移动主导航",
      });
      await expect(appNavigation.locator("a[aria-current='page']")).toHaveCount(1);
      await expect(appNavigation.locator(`a[aria-current='page'][href='${route.path}']`)).toHaveCount(1);

      if (viewport.name === "desktop") {
        const dimensions = await page.evaluate(() => ({
          viewportHeight: window.innerHeight,
          documentHeight: document.documentElement.scrollHeight,
          overflow: document.documentElement.scrollHeight - window.innerHeight,
        }));
        expect(dimensions.overflow, JSON.stringify(dimensions)).toBeLessThanOrEqual(1);
      }

      await page.screenshot({
        path: testInfo.outputPath(`${viewport.name}-${route.path.slice(1)}.png`),
        fullPage: false,
      });
    }
  });
}
