"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { WorldlineSession } from "./types";
import { forkWorldlineBranchAction } from "./full-actions";
import type { FullWorldlineView, WorldlineWorkspaceData } from "./full-queries";
import { WorldlineBranches } from "./worldline-branches";
import { WorldlineComparisonPanel } from "./worldline-comparison";
import { WorldSelector } from "./world-selector";
import { WorldlineStart } from "./worldline-start";
import { WorldlineStateCard } from "./worldline-state-card";

function viewFor(worldline:FullWorldlineView,branch:FullWorldlineView["branches"][number],snapshots:WorldlineWorkspaceData["snapshots"]){const snapshot=snapshots.find((item)=>item.id===worldline.snapshotId);if(!snapshot)return null;return{id:`${worldline.id}:${branch.id}`,title:`${worldline.title} · ${branch.label}`,snapshot:{id:snapshot.id,versionNumber:snapshot.versionNumber,capturedAt:snapshot.capturedAt},rules:worldline.rules,mappings:{strengths:worldline.mappings.filter((item)=>item.status==="confirmed"&&item.kind==="strength").map((item)=>item.worldAttribute),limitations:worldline.mappings.filter((item)=>item.status==="confirmed"&&item.kind==="limitation").map((item)=>item.worldAttribute)},state:branch.currentState};}

export function WorldlineWorkspace({data,liteSession}:{data:WorldlineWorkspaceData;liteSession:WorldlineSession|null}){
  const [workspace,setWorkspace]=useState(data);const [starting,setStarting]=useState(data.worldlines.length===0);const [worldlineId,setWorldlineId]=useState(data.worldlines[0]?.id??"");const worldline=workspace.worldlines.find((item)=>item.id===worldlineId)??workspace.worldlines[0];const [branchId,setBranchId]=useState(worldline?.branches[0]?.id??"");const branch=worldline?.branches.find((item)=>item.id===branchId)??worldline?.branches[0];const [turnStatus,setTurnStatus]=useState<string|null>(null);const [error,setError]=useState<string|null>(null);const [loading,setLoading]=useState(false);const [branchLabel,setBranchLabel]=useState("");const [compareKey,setCompareKey]=useState("");
  const comparisons=useMemo(()=>workspace.worldlines.flatMap((item)=>item.branches.map((candidate)=>viewFor(item,candidate,workspace.snapshots)).filter((value):value is NonNullable<typeof value>=>Boolean(value))),[workspace]);const left=worldline&&branch?viewFor(worldline,branch,workspace.snapshots):null;const right=comparisons.find((item)=>item.id===compareKey)??null;const latest=branch?.events.at(-1);
  function selectWorldline(id:string){setWorldlineId(id);const next=workspace.worldlines.find((item)=>item.id===id);setBranchId(next?.branches[0]?.id??"");setTurnStatus(null);setError(null);}
  async function advance(optionId:string){
    if(!branch||!worldline)return;
    setLoading(true);setError(null);setTurnStatus(null);
    try{
      const response=await fetch("/api/worldline/turn",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({branchId:branch.id,optionId,expectedSequence:branch.currentSequence})});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error?.message??"状态没有保存，请重试。");
      setWorkspace((current)=>({
        ...current,
        worldlines:current.worldlines.map((item)=>{
          if(item.id!==worldline.id)return item;
          return{
            ...item,
            branches:item.branches.map((candidate)=>{
              if(candidate.id!==branch.id)return candidate;
              return{
                ...candidate,
                currentSequence:candidate.currentSequence+1,
                currentState:body.state,
                events:[...candidate.events,{
                  id:body.eventId,
                  sequence:candidate.currentSequence+1,
                  optionId,
                  narrative:body.narrative,
                  eventSummary:body.eventSummary,
                  resultState:body.state,
                  nextOptions:body.nextOptions,
                  ruleRationale:body.ruleRationale,
                  createdAt:new Date().toISOString(),
                }],
              };
            }),
          };
        }),
      }));
      setTurnStatus(body.narrative);
    }catch(caught){setError(caught instanceof Error?caught.message:"状态没有保存，请重试。");}
    finally{setLoading(false);}
  }
  async function fork(){if(!latest||!branchLabel.trim())return;const form=new FormData();form.set("eventId",latest.id);form.set("label",branchLabel);const result=await forkWorldlineBranchAction(form);if(!result.ok){setError(result.message);return;}setTurnStatus("分支已建立。刷新页面后可独立推进。");setBranchLabel("");}
  if(starting)return <div className="grid gap-5"><WorldlineStart templates={workspace.templates} customRules={workspace.customRules} snapshots={workspace.snapshots}/>{workspace.worldlines.length?<Button variant="ghost" onClick={()=>setStarting(false)}>返回现有世界线</Button>:null}{workspace.worldlines.length?<details className="rounded-[var(--radius-card)] border bg-white p-5"><summary className="cursor-pointer font-semibold">Worldline Lite 早期短推演</summary><div className="mt-5"><WorldSelector initialSession={liteSession}/></div></details>:<WorldSelector initialSession={liteSession}/>}</div>;
  if(!worldline||!branch)return <WorldlineStart templates={workspace.templates} customRules={workspace.customRules} snapshots={workspace.snapshots}/>;
  const snapshot=workspace.snapshots.find((item)=>item.id===worldline.snapshotId);
  return <div className="grid gap-8"><div className="flex flex-wrap items-end justify-between gap-4"><label className="grid min-w-64 gap-2 text-sm font-semibold">当前 Worldline<select value={worldline.id} onChange={(e)=>selectWorldline(e.target.value)} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3">{workspace.worldlines.map((item)=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><Button variant="secondary" onClick={()=>setStarting(true)}>开启新世界线</Button></div>
    <div className="grid gap-6 lg:grid-cols-12"><main className="grid content-start gap-5 lg:col-span-7"><section className="rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--violet-100)] p-5"><p className="text-xs font-semibold text-[var(--violet-600)]">虚构叙事 · 不写回现实</p><h2 className="mt-2 text-2xl font-semibold">这轮发生了什么</h2><p className="mt-3 leading-8">{latest?.narrative??"世界线已经开启，等待第一个选择。"}</p><p className="mt-3 text-sm text-[var(--text-secondary)]">{latest?.ruleRationale}</p></section><section className="grid gap-3" aria-labelledby="choices-heading"><h3 id="choices-heading" className="text-xl font-semibold">下一步选择</h3>{latest?.nextOptions.map((option)=><button key={option.id} type="button" disabled={loading} onClick={()=>advance(option.id)} className="rounded-[var(--radius-control)] border bg-white p-4 text-left hover:border-[var(--violet-600)] disabled:opacity-60"><span className="font-semibold">{option.label}</span><span className="mt-1 block text-sm text-[var(--text-secondary)]">{option.description}</span></button>)}</section>{turnStatus?<p role="status" className="rounded-[var(--radius-control)] bg-[var(--brand-soft)] p-4 text-sm">{turnStatus}</p>:null}{error?<p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] p-4 text-sm text-[var(--danger)]">{error}</p>:null}<WorldlineComparisonPanel left={left!} right={right??left!}/></main>
      <aside className="grid content-start gap-5 lg:col-span-5"><section className="rounded-[var(--radius-card)] border bg-white p-5"><p className="text-sm font-semibold text-[var(--brand-primary)]">真实档案 · 只读</p><p className="mt-2 font-semibold">Profile v{snapshot?.versionNumber}</p><p className="mt-1 text-sm text-[var(--text-secondary)]">启动后固定，不随当前档案漂移</p><ul className="mt-3 grid gap-2 text-sm">{worldline.mappings.filter((item)=>item.status==="confirmed").map((item)=><li key={`${item.sourceProfileItemId}-${item.kind}`}>{item.kind==="strength"?"优势":"限制"}：{item.worldAttribute}<span className="block text-xs text-[var(--text-secondary)]">来源：{item.sourceStatement}</span></li>)}</ul></section><WorldlineStateCard state={branch.currentState}/><WorldlineBranches branches={worldline.branches} selectedId={branch.id} onSelect={setBranchId}/><section className="grid gap-2"><label className="grid gap-2 text-sm font-semibold">新分支名称<input value={branchLabel} onChange={(e)=>setBranchLabel(e.target.value)} className="min-h-11 rounded-[var(--radius-control)] border px-3"/></label><Button variant="secondary" onClick={fork} disabled={!branchLabel.trim()||!latest}>从当前节点建立分支</Button></section><label className="grid gap-2 text-sm font-semibold">对比对象<select value={compareKey} onChange={(e)=>setCompareKey(e.target.value)} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3"><option value="">当前分支自身</option>{comparisons.filter((item)=>item.id!==left?.id).map((item)=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label></aside></div>
    <details className="rounded-[var(--radius-card)] border bg-white p-5"><summary className="cursor-pointer font-semibold">Worldline Lite 早期短推演</summary><div className="mt-5"><WorldSelector initialSession={liteSession}/></div></details>
  </div>;
}
