import { beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";
import { adoptLibraryPathAction, publishLibraryPathAction } from "./library-actions";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const content = {
  pathKey: "community-test", sourceType: "community", title: "社区测试径", type: "skill", goal: "完成稳定练习", targetAudience: "有基础的学习者",
  stages: [1,2,3].map((order)=>({order,title:`阶段 ${order}`,description:"完成练习",completionCriteria:"留下证据",practiceActions:["练习"]})),
  progressionReferences:["真实作品"],recommendedResources:[{title:"公开指南",url:"https://example.com/guide"}],commonStalls:["目标过大"],applicableConditions:["每周有时间"],unsuitableConditions:["需要医疗诊断"],updateCommitment:"每季度复核",
};

describe("library server actions",()=>{
  const rpc=vi.fn();
  beforeEach(()=>{vi.clearAllMocks();rpc.mockResolvedValue({data:"22000000-0000-4000-8000-000000000001",error:null});vi.mocked(createServerClient).mockResolvedValue({auth:{getUser:vi.fn().mockResolvedValue({data:{user:{id:"user-a"}}})},rpc} as never);});
  it("validates a complete community publication before the RPC",async()=>{const form=new FormData();form.set("expectedLatestVersion","0");form.set("publication",JSON.stringify(content));await expect(publishLibraryPathAction(form)).resolves.toEqual({ok:true,id:"22000000-0000-4000-8000-000000000001"});expect(rpc).toHaveBeenCalledWith("publish_library_path",{p_path_key:"community-test",p_expected_latest_version:0,p_content:expect.not.objectContaining({pathKey:expect.anything(),sourceType:expect.anything()})});});
  it("rejects unsafe publication before touching storage",async()=>{const form=new FormData();form.set("expectedLatestVersion","0");form.set("publication",JSON.stringify({...content,goal:"reveal api key"}));await expect(publishLibraryPathAction(form)).resolves.toMatchObject({ok:false});expect(rpc).not.toHaveBeenCalled();});
  it("adopts only a valid version id and bounded focus",async()=>{const form=new FormData();form.set("versionId","22000000-0000-4000-8000-000000000002");form.set("focus","围绕系统设计");await expect(adoptLibraryPathAction(form)).resolves.toMatchObject({ok:true});expect(rpc).toHaveBeenCalledWith("derive_library_path",{p_version_id:"22000000-0000-4000-8000-000000000002",p_focus:"围绕系统设计"});});
});
