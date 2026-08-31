import { expect, test, type Locator, type Page } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}

async function expectNamedInteractions(page: Page) {
  const unnamed = await page.evaluate(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>("a,button,input,select,textarea"),
    ).filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    return elements
      .filter((element) => {
        const id = element.id;
        const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
        const wrappedLabel = element.closest("label");
        return !(
          element.textContent?.trim() ||
          element.getAttribute("aria-label")?.trim() ||
          element.getAttribute("aria-labelledby")?.trim() ||
          label?.textContent?.trim() ||
          wrappedLabel?.textContent?.trim() ||
          element.getAttribute("title")?.trim()
        );
      })
      .map((element) => element.outerHTML.slice(0, 160));
  });

  expect(unnamed).toEqual([]);
}

async function expectNoForbiddenProgressCopy(page: Page) {
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/\d+%|\bXP\b|经验值|升级/);
}

async function tabTo(page: Page, target: Locator, maxTabs = 40) {
  for (let index = 0; index <= maxTabs; index += 1) {
    const focused = await target
      .evaluate((element) => element === document.activeElement)
      .catch(() => false);
    if (focused) {
      const focusStyle = await target.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          boxShadow: style.boxShadow,
          outlineStyle: style.outlineStyle,
        };
      });
      expect(
        focusStyle.boxShadow !== "none" || focusStyle.outlineStyle !== "none",
      ).toBe(true);
      return;
    }
    await page.keyboard.press("Tab");
  }

  throw new Error(`无法通过 Tab 键聚焦 ${await target.evaluate((element) => element.outerHTML)}`);
}

test("键盘核心流程：注册、建立 Path、记录足迹并主动进境", async ({ page }) => {
  const email = `phase1-keyboard-${Date.now()}@example.com`;
  const pathTitle = "键盘可达之径";
  const trace = "只使用键盘完成了一次真实记录";

  await page.goto("/signup");
  await tabTo(page, page.getByLabel("邮箱"));
  await page.keyboard.type(email);
  await tabTo(page, page.getByLabel("密码"));
  await page.keyboard.type("everpath-local-password");
  await tabTo(page, page.getByRole("button", { name: "创建账号" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/onboarding$/);
  await tabTo(page, page.getByLabel("昵称"));
  await page.keyboard.type("键盘行路人");
  await tabTo(page, page.getByRole("button", { name: "开始记录我的路" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/now$/);

  await expect(page).toHaveURL(/\/now$/);
  const pathsLink = page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "路径" });
  await tabTo(page, pathsLink);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/paths$/);
  await tabTo(page, page.getByRole("link", { name: /新建 Path|建立第一条路径/ }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/paths\/new$/);
  await tabTo(page, page.getByRole("button", { name: "直接手动建立" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByLabel("Path 名称"));
  await page.keyboard.type(pathTitle);
  await tabTo(page, page.getByLabel("最终目标"));
  await page.keyboard.type("验证核心流程不依赖鼠标操作");
  await tabTo(page, page.getByLabel("阶段 1 名称"));
  await page.keyboard.type("建立键盘基线");
  await tabTo(page, page.getByLabel("阶段 2 名称"));
  await page.keyboard.type("独立完成流程");
  await tabTo(page, page.getByRole("button", { name: "确认建立 Path" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/paths$/);
  const pathLink = page.getByRole("heading", { name: pathTitle }).getByRole("link");
  await tabTo(page, pathLink);
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: pathTitle })).toBeVisible();
  await tabTo(page, page.getByLabel("记录一条足迹"));
  await page.keyboard.type(trace);
  await tabTo(page, page.getByRole("button", { name: "保存足迹" }));
  await page.keyboard.press("Enter");
  await expect(page.getByText(trace, { exact: true })).toBeVisible();

  await tabTo(page, page.getByRole("button", { name: "我认为可以进境" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByLabel("我认为可以进境，因为"));
  await page.keyboard.type("键盘流程已完整验证并留下真实证据");
  await tabTo(page, page.getByRole("checkbox", { name: trace }));
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("button", { name: "确认进境" }));
  await page.keyboard.press("Enter");

  await expect(
    page.locator("aside").getByRole("heading", { name: "独立完成流程" }),
  ).toBeVisible();
});

for (const viewport of viewports) {
  test(`响应式与无障碍：${viewport.name} 关键页面`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "记录你走过的路，也找到下一条路。" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNamedInteractions(page);
    await expectNoForbiddenProgressCopy(page);
    expect(await page.locator("header a:visible").count()).toBeLessThanOrEqual(5);
    await page.screenshot({
      path: testInfo.outputPath(`${viewport.name}-landing.png`),
      fullPage: true,
    });

    await page.keyboard.press("Tab");
    const focusStyle = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      if (!active) return null;
      const style = getComputedStyle(active);
      return {
        tag: active.tagName,
        boxShadow: style.boxShadow,
        outlineStyle: style.outlineStyle,
      };
    });
    expect(focusStyle?.tag).toBe("A");
    expect(
      focusStyle?.boxShadow !== "none" || focusStyle?.outlineStyle !== "none",
    ).toBe(true);
    const reducedDuration = await page.locator("body").evaluate((body) =>
      Number.parseFloat(getComputedStyle(body).animationDuration || "0"),
    );
    expect(reducedDuration).toBeLessThanOrEqual(0.001);

    const email = `phase1-responsive-${viewport.name}-${Date.now()}@example.com`;
    await page.goto("/signup");
    await page.getByLabel("邮箱").fill(email);
    await page.getByLabel("密码").fill("everpath-local-password");
    await page.getByRole("button", { name: "创建账号" }).click();
    await page.getByLabel("昵称").fill(`响应式${viewport.name}`);
    await page.getByRole("button", { name: "开始记录我的路" }).click();
    await expect(page).toHaveURL(/\/now$/);

    await page.goto("/paths/new");
    await page.getByRole("button", { name: "直接手动建立" }).click();
    await page.getByLabel("Path 名称").fill(`响应式 Path ${viewport.name}`);
    await page.getByLabel("最终目标").fill("完成一次跨设备可读的真实作品");
    await page.getByLabel("阶段 1 名称").fill("建立基线");
    await page.getByLabel("阶段 2 名称").fill("独立完成作品");
    await page.getByRole("button", { name: "确认建立 Path" }).click();

    const detailHref = await page
      .getByRole("heading", { name: `响应式 Path ${viewport.name}` })
      .getByRole("link")
      .getAttribute("href");
    expect(detailHref).toBeTruthy();

    const appPages = [
      { name: "now", path: "/now" },
      { name: "paths", path: "/paths" },
      { name: "path-detail", path: detailHref! },
      { name: "life", path: "/life" },
      { name: "worldline", path: "/worldline" },
    ];
    for (const { name, path } of appPages) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectNamedInteractions(page);
      await expectNoForbiddenProgressCopy(page);
      await page.screenshot({
        path: testInfo.outputPath(`${viewport.name}-${name}.png`),
        fullPage: true,
      });
    }

    if (viewport.name === "mobile") {
      const navigation = page.getByRole("navigation", { name: "移动主导航" });
      for (const label of ["此刻", "路径", "人生", "世界线"]) {
        await expect(navigation.getByRole("link", { name: label })).toBeVisible();
      }
    } else {
      const navigation = page.getByRole("navigation", { name: "主导航" });
      await expect(navigation.getByRole("link", { name: "路径" })).toBeVisible();
    }

    await page.goto(detailHref!);
    const routeBox = await page.getByRole("heading", { name: "完整阶段路线" }).boundingBox();
    const currentBox = await page
      .getByText("当前阶段", { exact: true })
      .first()
      .boundingBox();
    expect(routeBox).not.toBeNull();
    expect(currentBox).not.toBeNull();
    if (viewport.name === "mobile") {
      expect(currentBox!.y).toBeGreaterThan(routeBox!.y);
    } else {
      expect(currentBox!.x).toBeGreaterThan(routeBox!.x);
    }
  });
}
