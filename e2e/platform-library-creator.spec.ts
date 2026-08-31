import { expect,test } from "@playwright/test";

import { adoptLibraryPath,openPlatformSection,signUpForPlatform } from "./platform-helpers";

test("平台 Library：来源可见、独立采用、评价与不可变创作者版本",async({page})=>{const suffix=Date.now();const pathKey=`phase5-community-${suffix}`;const communityTitle=`可验证练习之径 ${suffix}`;const revisedTitle=`${communityTitle}（修订）`;await signUpForPlatform(page,"p5-library");await adoptLibraryPath(page);await page.goto("/paths");await expect(page.getByRole("heading",{name:"深度阅读与表达"})).toBeVisible();

  await page.goto("/platform");await openPlatformSection(page,"Marketplace");await expect(page.getByText("Everpath 官方 · v1").first()).toBeVisible();await expect(page.getByText("林岚写作工作室 · v1").first()).toBeVisible();await expect(page.getByText("付费 · 暂未开放购买").first()).toBeVisible();await expect(page.locator("body")).not.toContainText(/结账|银行卡|采用者邮箱/);
  await page.getByLabel("深度阅读与表达评分").selectOption("4");await page.getByLabel("深度阅读与表达评价").fill("来源、边界和维护承诺都清楚");await page.getByRole("button",{name:"提交深度阅读与表达评价"}).click();await expect(page.getByRole("status")).toContainText("评价已保存");

  await openPlatformSection(page,"我的发布");await page.getByLabel("Path key").fill(pathKey);await page.getByLabel("标题").fill(communityTitle);await page.getByRole("button",{name:"预览发布内容"}).click();await page.getByRole("button",{name:"确认发布 v1"}).click();await expect(page.getByText(`已发布 ${pathKey} v1`)).toBeVisible();await page.reload();await openPlatformSection(page,"我的发布");await expect(page.getByText(`${communityTitle} · ${pathKey} · v1`)).toBeVisible();await openPlatformSection(page,"Path Library");await page.getByRole("button",{name:`查看${communityTitle}`}).click();await page.getByLabel(`${communityTitle}的个性化重点`).fill("保持第一版节奏");await page.getByRole("button",{name:`预览${communityTitle}适配`}).click();await page.getByRole("button",{name:`确认采用${communityTitle}`}).click();await expect(page.getByText("已加入你的 Paths；上游更新不会覆盖这个副本。")).toBeVisible();

  await openPlatformSection(page,"我的发布");await page.getByLabel("Path key").fill(pathKey);await page.getByLabel("标题").fill(revisedTitle);await page.getByRole("button",{name:"预览发布内容"}).click();await page.getByRole("button",{name:"确认发布 v2"}).click();await expect(page.getByText(`已发布 ${pathKey} v2`)).toBeVisible();await page.reload();await openPlatformSection(page,"我的发布");await expect(page.getByText(`${communityTitle} · ${pathKey} · v1`)).toBeVisible();await expect(page.getByText(`${revisedTitle} · ${pathKey} · v2`)).toBeVisible();

  await page.goto("/paths");await expect(page.getByRole("heading",{name:"深度阅读与表达"})).toBeVisible();await expect(page.getByRole("heading",{name:communityTitle})).toBeVisible();await expect(page.getByRole("heading",{name:revisedTitle})).toHaveCount(0);});
