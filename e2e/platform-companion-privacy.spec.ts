import { expect,test } from "@playwright/test";

import { adoptLibraryPath,expectNoHorizontalOverflow,openPlatformSection,signUpForPlatform } from "./platform-helpers";

test("平台 Companion：最小范围建议、来源审计、撤销与响应式边界",async({page},testInfo)=>{await signUpForPlatform(page,"p5-companion");await adoptLibraryPath(page);await page.reload();await openPlatformSection(page,"Companion");await expect(page.getByText("建议不能自动进境或执行外部操作。")).toBeVisible();await expect(page.locator("body")).not.toContainText(/全部人生档案|动态信息流|排行榜|结账/);await page.getByRole("button",{name:"启用编程导师"}).click();await expect(page.getByRole("status")).toContainText("明确范围授权");await page.reload();await openPlatformSection(page,"Companion");await expect(page.getByText(/已授权数据：Path 结构、关联记录 · 深度阅读与表达/)).toBeVisible();

  await page.getByRole("button",{name:"生成获批范围内的建议"}).click();await expect(page.getByRole("status")).toContainText("建议已生成");await page.reload();await openPlatformSection(page,"Companion");await expect(page.getByText(/来源：深度阅读与表达 · 建立阅读问题 · 0 条记录/)).toBeVisible();await openPlatformSection(page,"权限与审计");await expect(page.getByRole("heading",{name:"授权与审计"})).toBeVisible();await expect(page.getByText("Companion · suggested",{exact:false})).toBeVisible();await openPlatformSection(page,"Companion");

  await page.setViewportSize({width:390,height:844});await expectNoHorizontalOverflow(page);await page.keyboard.press("Tab");await expect(page.locator(":focus-visible")).toBeVisible();await page.screenshot({path:testInfo.outputPath("phase5-platform-390.png"),fullPage:true});await page.setViewportSize({width:1440,height:900});await expectNoHorizontalOverflow(page);await page.screenshot({path:testInfo.outputPath("phase5-platform-1440.png"),fullPage:true});

  await page.getByRole("button",{name:"撤销 Companion 授权"}).click();await expect(page.getByRole("status")).toContainText("授权已撤销");await page.reload();await openPlatformSection(page,"Companion");await expect(page.getByRole("button",{name:"启用编程导师"})).toBeVisible();await page.goto("/paths");await expect(page.getByText("当前阶段：").locator("..")).toContainText("建立阅读问题");});
