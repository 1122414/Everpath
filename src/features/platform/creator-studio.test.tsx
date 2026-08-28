import { render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach,describe,expect,it,vi } from "vitest";
import { publishLibraryPathAction } from "./library-actions";
import { CreatorStudio } from "./creator-studio";
vi.mock("./library-actions",()=>({publishLibraryPathAction:vi.fn()}));
describe("CreatorStudio",()=>{beforeEach(()=>{vi.clearAllMocks();vi.mocked(publishLibraryPathAction).mockResolvedValue({ok:true,id:"version"});});it("separates preview from immutable publication",async()=>{const user=userEvent.setup();render(<CreatorStudio ownVersions={[]}/>);expect(screen.getByLabelText("适用条件")).toBeVisible();expect(screen.getByLabelText("不适用条件")).toBeVisible();expect(screen.getByLabelText("更新承诺")).toBeVisible();await user.click(screen.getByRole("button",{name:"预览发布内容"}));expect(screen.getByRole("heading",{name:"预览：我的社区 Path"})).toBeVisible();expect(publishLibraryPathAction).not.toHaveBeenCalled();await user.click(screen.getByRole("button",{name:"确认发布 v1"}));expect(publishLibraryPathAction).toHaveBeenCalled();});});
