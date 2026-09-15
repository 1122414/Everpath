import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

async function expectNamedInteractions(page: Page) {
  const unnamed = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("a,button,input,select,textarea"))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
      .filter((element) => {
        const id = element.id;
        const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
        return !(
          element.textContent?.trim() ||
          element.getAttribute("aria-label")?.trim() ||
          element.getAttribute("aria-labelledby")?.trim() ||
          label?.textContent?.trim() ||
          element.closest("label")?.textContent?.trim()
        );
      })
      .map((element) => element.outerHTML.slice(0, 160)),
  );
  expect(unnamed).toEqual([]);
}

for (const viewport of viewports) {
  test(`Phase 2 伴行工作台：${viewport.name} 成功、失败与可访问状态`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const email = `phase2-responsive-${viewport.name}-${Date.now()}@example.com`;
    const pathTitle = `伴行工作台 ${viewport.name}`;

    await page.goto("/signup");
    await page.getByLabel("邮箱").fill(email);
    await page.getByLabel("密码").fill("everpath-local-password");
    await page.getByRole("button", { name: "创建账号" }).click();
    await page.getByLabel("昵称").fill(`伴行${viewport.name}`);
    await page.getByRole("button", { name: "开始记录我的路" }).click();

    await page.goto("/paths/new");
    await page.getByRole("button", { name: "直接手动建立" }).click();
    await page.getByLabel("Path 名称").fill(pathTitle);
    await page.getByLabel("最终目标").fill("完成一次跨设备可读的真实练习");
    await page.getByLabel("阶段 1 名称").fill("建立节奏");
    await page.getByLabel("阶段说明（可选）").first().fill("用短练习建立稳定反馈");
    await page.getByLabel("阶段 2 名称").fill("独立完成");
    await page.getByRole("button", { name: "确认建立 Path" }).click();
    await page.getByRole("heading", { name: pathTitle }).getByRole("link").click();
  await page.getByText("伴行 · 下一步与路线调整", { exact: true }).click();

    const routeHeading = page.getByRole("heading", { name: "完整阶段路线" });
    const workbench = page.getByRole("region", { name: "伴行工作台" });
    const primary = page.getByRole("region", { name: "优先行动" });
    const supporting = page.getByRole("complementary", { name: "规划与资源" });
    await expect(workbench).toBeVisible();
    expect(await workbench.getByRole("heading", { name: "伴行工作台" }).count()).toBe(1);
    expect((await routeHeading.boundingBox())!.y).toBeLessThan((await workbench.boundingBox())!.y);
    await expect(page.getByRole("navigation", { name: "主导航" }).getByText("伴行")).toHaveCount(0);

    const primaryBox = await primary.boundingBox();
    const supportingBox = await supporting.boundingBox();
    expect(primaryBox).not.toBeNull();
    expect(supportingBox).not.toBeNull();
    if (viewport.name === "desktop") {
      expect(supportingBox!.x).toBeGreaterThan(primaryBox!.x);
    } else {
      expect(supportingBox!.y).toBeGreaterThan(primaryBox!.y);
    }

    await primary.getByRole("button", { name: "生成下一步行动" }).click();
    await expect(primary.getByRole("article")).toHaveCount(2);

    await page.route("**/api/companion/resources", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "RESOURCE_PROVIDER_ERROR", message: "暂时不可用" } }),
      });
    });
    await supporting.getByRole("button", { name: "推荐当前阶段资源" }).click();
    const alert = supporting.getByRole("alert");
    await expect(alert).toContainText("资源推荐暂时不可用，请稍后重试。");
    await expect(supporting.getByRole("button", { name: "重新推荐当前阶段资源" })).toBeVisible();

    const retry = supporting.getByRole("button", { name: "重新推荐当前阶段资源" });
    await retry.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    const focusStyle = await retry.evaluate((element) => {
      const style = getComputedStyle(element);
      return { boxShadow: style.boxShadow, outlineStyle: style.outlineStyle };
    });
    expect(focusStyle.boxShadow !== "none" || focusStyle.outlineStyle !== "none").toBe(true);
    const transitionSeconds = await retry.evaluate((element) => {
      const value = getComputedStyle(element).transitionDuration.split(",")[0].trim();
      const amount = Number.parseFloat(value || "0");
      return value.endsWith("ms") ? amount / 1000 : amount;
    });
    expect(transitionSeconds).toBeLessThanOrEqual(0.001);

    await expectNoHorizontalOverflow(page);
    await expectNamedInteractions(page);
    expect(await page.locator("body").innerText()).not.toMatch(
      /签到|连续打卡|\d+%|\bXP\b|经验值|升级|自动推进|自动进境/,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`phase2-companion-${viewport.name}.png`),
      fullPage: true,
    });
  });
}
