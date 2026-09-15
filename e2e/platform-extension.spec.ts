import { expect,test } from "@playwright/test";

import { adoptLibraryPath,signUpForPlatform } from "./platform-helpers";

test("平台 Extension：候选确认、幂等导入与撤销",async({page})=>{await signUpForPlatform(page,"p5-extension");await adoptLibraryPath(page);await page.reload();await page.getByRole("tab",{name:"Extension",exact:true}).click();await page.getByRole("button",{name:"授权 GitHub 活动手动试点"}).click();await expect(page.getByRole("status")).toContainText("最小范围授权已启用");await page.reload();

  const activityTitle="完成 Phase 5 可审阅提交";await page.getByLabel("外部活动 ID").fill("github-phase5-pr-1");await page.getByLabel("活动标题").fill(activityTitle);await page.getByLabel("活动摘要").fill("包含真实测试与审阅记录");await page.getByLabel("HTTPS 原始来源").fill("https://github.com/example/everpath/pull/5");await page.getByRole("button",{name:"检测并生成候选"}).click();await expect(page.getByRole("status")).toContainText("待确认候选");await page.reload();await expect(page.getByText("确认前尚未进入人生档案")).toBeVisible();

  await page.goto("/now");await expect(page.locator("body")).not.toContainText(activityTitle);await page.goto("/platform#extension");await page.getByRole("button",{name:"确认并写入足迹"}).click();await expect(page.getByRole("status")).toContainText("候选状态已更新");await page.goto("/now");await expect(page.getByLabel("最近发生在我身上的变化").getByText(new RegExp(activityTitle))).toHaveCount(1);

  await page.goto("/platform#extension");await page.getByLabel("外部活动 ID").fill("github-phase5-pr-1");await page.getByLabel("活动标题").fill(activityTitle);await page.getByLabel("活动摘要").fill("重复投递不应产生第二条人生记录");await page.getByLabel("HTTPS 原始来源").fill("https://github.com/example/everpath/pull/5");await page.getByRole("button",{name:"检测并生成候选"}).click();await expect(page.getByRole("status")).toContainText("待确认候选");await page.goto("/now");await expect(page.getByLabel("最近发生在我身上的变化").getByText(new RegExp(activityTitle))).toHaveCount(1);

  const ignoredTitle="不进入人生档案的候选";await page.goto("/platform#extension");await page.getByLabel("外部活动 ID").fill("github-phase5-ignore-1");await page.getByLabel("活动标题").fill(ignoredTitle);await page.getByLabel("活动摘要").fill("用户明确选择忽略");await page.getByLabel("HTTPS 原始来源").fill("https://github.com/example/everpath/issues/6");await page.getByRole("button",{name:"检测并生成候选"}).click();await expect(page.getByRole("status")).toContainText("待确认候选");await page.reload();await page.getByRole("button",{name:"忽略候选"}).click();await expect(page.getByRole("status")).toContainText("候选状态已更新");await page.goto("/now");await expect(page.locator("body")).not.toContainText(ignoredTitle);

  await page.goto("/platform#extension");await page.getByRole("button",{name:"撤销 Extension 授权"}).click();await expect(page.getByRole("status")).toContainText("授权已撤销");await page.reload();await expect(page.getByRole("button",{name:"授权 GitHub 活动手动试点"})).toBeVisible();await expect(page.getByRole("button",{name:"检测并生成候选"})).toHaveCount(0);await page.goto("/life");await expect(page.getByRole("heading",{name:"我走过的时间"})).toBeVisible();});
