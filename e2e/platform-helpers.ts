import { expect, type Page } from "@playwright/test";

export async function signUpForPlatform(page:Page,prefix:string){await page.goto("/signup");await page.getByLabel("邮箱").fill(`${prefix}-${Date.now()}@example.com`);await page.getByLabel("密码").fill("everpath-local-password");await page.getByRole("button",{name:"创建账号"}).click();await page.getByLabel("昵称").fill("平台试点用户");await page.getByRole("button",{name:"开始记录我的路"}).click();await page.getByRole("heading",{level:1,name:/你好/}).waitFor();}

export async function openPlatformSection(page:Page,name:"Path Library"|"Marketplace"|"我的发布"|"Extension"|"Companion"|"权限与审计"){await page.getByRole("button",{name,exact:true}).click();}

export async function adoptLibraryPath(page:Page,title="深度阅读与表达"){await page.goto("/platform");await expect(page.getByRole("heading",{name:"万径"})).toBeVisible();await page.getByRole("button",{name:`查看${title}`}).click();await page.getByLabel(`${title}的个性化重点`).fill("保留可核验的练习证据");await page.getByRole("button",{name:`预览${title}适配`}).click();await expect(page.getByText("尚未加入 Paths").first()).toBeVisible();await page.getByRole("button",{name:`确认采用${title}`}).click();await expect(page.getByRole("status")).toContainText("已加入你的 Paths");}

export async function expectNoHorizontalOverflow(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
