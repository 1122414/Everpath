import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { forkWorldlineBranchAction } from "./full-actions";
import type { WorldlineWorkspaceData } from "./full-queries";
import { WORLD_RULE_PRESETS } from "./rules";
import { WorldlineWorkspace } from "./worldline-workspace";

vi.mock("./full-actions",async(importOriginal)=>({...await importOriginal<typeof import("./full-actions")>(),forkWorldlineBranchAction:vi.fn()}));
const state={turn:1,worldTime:"第 2 日",identity:"学院成员",abilities:["符文结构理解"],limitations:["高压施法容易仓促"],relationships:[{name:"同盟引路人",status:"trusted" as const}],assets:["符文册","学院通行证"],majorChoices:["研究受控符文"]};
const data:WorldlineWorkspaceData={templates:[],customRules:[],snapshots:[{id:"19100000-0000-4000-8000-000000000001",versionNumber:2,capturedAt:"2026-08-29T00:00:00Z",reason:"manual_fact",items:[]}],worldlines:[{id:"19200000-0000-4000-8000-000000000001",title:"符文人生",snapshotId:"19100000-0000-4000-8000-000000000001",rules:{...WORLD_RULE_PRESETS.magic.rules},createdAt:"2026-08-29T00:00:00Z",mappings:[
  {sourceProfileItemId:"19300000-0000-4000-8000-000000000001",sourceStatement:"擅长拆解",sourceCategory:"skill",kind:"strength",worldAttribute:"符文结构理解",rationale:"真实技能映射",uncertainty:"low",status:"confirmed"},
  {sourceProfileItemId:"19300000-0000-4000-8000-000000000002",sourceStatement:"容易仓促",sourceCategory:"correction",kind:"limitation",worldAttribute:"高压施法容易仓促",rationale:"真实修正限制",uncertainty:"low",status:"confirmed"},
],branches:[{id:"19400000-0000-4000-8000-000000000001",label:"原始世界线",currentSequence:1,currentState:state,parentBranchId:null,forkedFromEventId:null,events:[{id:"19500000-0000-4000-8000-000000000001",sequence:1,optionId:"study-magic",narrative:"你进入学院，并让优势与限制共同影响结果。",eventSummary:"研究受控符文",resultState:state,nextOptions:[{id:"study-magic",label:"研究受控符文",description:"继续学习",risk:"bold"},{id:"join-guild",label:"加入公会协作",description:"建立关系",risk:"steady"},{id:"conserve-resources",label:"保存关键资源",description:"应对稀缺",risk:"careful"}],ruleRationale:"公会与稀缺规则共同约束",createdAt:"2026-08-29T00:00:00Z"}]}]}]};

describe("full Worldline workspace",()=>{
  beforeEach(()=>{vi.clearAllMocks();vi.mocked(forkWorldlineBranchAction).mockResolvedValue({ok:true,id:"branch-2"});vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({eventId:"event-2",state:{...state,turn:2,worldTime:"第 3 日",majorChoices:[...state.majorChoices,"加入公会协作"]},nextOptions:data.worldlines[0].branches[0].events[0].nextOptions,narrative:"关系开始建立信任。",eventSummary:"加入公会协作",ruleRationale:"公会规则"})));});
  it("keeps Real Self, fiction, state and branches explicit",()=>{render(<WorldlineWorkspace data={data} liteSession={null}/>);expect(screen.getByText("真实档案 · 只读")).toBeVisible();expect(screen.getByText("虚构世界状态")).toBeVisible();expect(screen.getByText("Profile v2")).toBeVisible();expect(screen.getByText("高压施法容易仓促")).toBeVisible();expect(screen.getByRole("heading",{name:"这轮发生了什么"})).toBeVisible();expect(screen.getByRole("tree",{name:"世界线分支"})).toHaveTextContent("原始世界线");});
  it("continues a turn and offers an independent fork",async()=>{const user=userEvent.setup();render(<WorldlineWorkspace data={data} liteSession={null}/>);await user.click(screen.getByRole("button",{name:/^加入公会协作/}));expect(await screen.findByRole("status")).toHaveTextContent("关系开始建立信任");await user.type(screen.getByLabelText("新分支名称"),"谨慎分支");await user.click(screen.getByRole("button",{name:"从当前节点建立分支"}));expect(forkWorldlineBranchAction).toHaveBeenCalled();});
  it("compares without scores or winners",async()=>{const user=userEvent.setup();const second=structuredClone(data);second.worldlines.push({...structuredClone(data.worldlines[0]),id:"19200000-0000-4000-8000-000000000002",title:"赛博人生",rules:{...WORLD_RULE_PRESETS.cyberpunk.rules}});render(<WorldlineWorkspace data={second} liteSession={null}/>);expect(screen.queryByRole("heading",{name:"结构化对比"})).not.toBeInTheDocument();await user.selectOptions(screen.getByLabelText("对比对象"),"19200000-0000-4000-8000-000000000002:19400000-0000-4000-8000-000000000001");expect(screen.getByRole("heading",{name:"结构化对比"})).toBeVisible();expect(screen.getByText(/技术水平/)).toBeVisible();expect(document.body.textContent).not.toMatch(/总分|赢家|%|XP/);});
  it("keeps the Lite flow available before a full Worldline exists",()=>{render(<WorldlineWorkspace data={{templates:[],customRules:[],snapshots:[],worldlines:[]}} liteSession={null}/>);expect(screen.getByRole("button",{name:"开始短推演"})).toBeVisible();});
});
