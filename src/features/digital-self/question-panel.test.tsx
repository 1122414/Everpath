import { render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach,describe,expect,it,vi } from "vitest";
import { requestDigitalSelfAnswer } from "./api-client";
import { QuestionPanel } from "./question-panel";
vi.mock("./api-client",()=>({requestDigitalSelfAnswer:vi.fn()}));
const result={sessionId:"session-1",answer:{summary:"记录显示表达逐步改善",observations:[{statement:"多次记录支持表达改善",classification:"evidence_inference" as const,evidenceIndexes:[0,1],uncertainty:"meaningful" as const}],conflicts:[{description:"稳定与探索的工作观并存",evidenceIndexes:[2,3]}],insufficientEvidence:false,missingEvidence:null,diagnosticBoundary:"我不能提供诊断。"},evidence:[
{type:"record" as const,id:"16100000-0000-4000-8000-000000000001",label:"第一次表达",summary:"第一次",happenedAt:"2026-06-01T08:00:00Z",classification:"user_fact" as const},
{type:"record" as const,id:"16100000-0000-4000-8000-000000000002",label:"第二次表达",summary:"第二次",happenedAt:"2026-08-01T08:00:00Z",classification:"user_fact" as const},
{type:"belief_version" as const,id:"16200000-0000-4000-8000-000000000001",label:"工作观 v1",summary:"稳定",happenedAt:"2026-05-01T08:00:00Z",classification:"user_fact" as const},
{type:"belief_version" as const,id:"16200000-0000-4000-8000-000000000002",label:"工作观 v2",summary:"探索",happenedAt:"2026-07-01T08:00:00Z",classification:"user_fact" as const}]};
describe("QuestionPanel",()=>{
 beforeEach(()=>{vi.clearAllMocks();vi.mocked(requestDigitalSelfAnswer).mockResolvedValue(result);});
 it("展示有分类的观察、引用、冲突和诊断边界",async()=>{const user=userEvent.setup();render(<QuestionPanel/>);await user.type(screen.getByLabelText("问 Digital Self"),"我的表达怎么变化？");await user.click(screen.getByRole("button",{name:"依据我的记录回答"}));expect(await screen.findByText("记录显示表达逐步改善")).toBeVisible();expect(screen.getByText("有证据推断")).toBeVisible();expect(screen.getByRole("link",{name:"证据：第一次表达"})).toBeVisible();expect(screen.getByText("稳定与探索的工作观并存")).toBeVisible();expect(screen.getByText("我不能提供诊断。")).toBeVisible();});
 it("失败时保留问题并提供重试",async()=>{const user=userEvent.setup();vi.mocked(requestDigitalSelfAnswer).mockRejectedValue(new Error("private"));render(<QuestionPanel/>);const input=screen.getByLabelText("问 Digital Self");await user.type(input,"我是怎么变化的？");await user.click(screen.getByRole("button",{name:"依据我的记录回答"}));expect(await screen.findByRole("alert")).toHaveTextContent("回答暂时无法生成");expect(input).toHaveValue("我是怎么变化的？");expect(screen.getByRole("button",{name:"重试回答"})).toBeVisible();});
});
