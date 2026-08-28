"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ProfileSnapshot } from "@/features/digital-self/types";
import { createWorldlineAction } from "./full-actions";
import type { CustomWorldRules, WorldlineTemplate } from "./full-queries";
import { proposeWorldMappings, type WorldMapping } from "./mapping";
import { MappingReview } from "./mapping-review";
import { RuleEditor } from "./rule-editor";
import type { WorldRules } from "./rules";

function date(value:string){return new Intl.DateTimeFormat("zh-CN",{timeZone:"UTC",year:"numeric",month:"long",day:"numeric"}).format(new Date(value));}
const RULE_LABELS:Record<keyof WorldRules,string>={society:"社会",technology:"技术",supernatural:"超自然",resources:"资源",mortality:"后果",education:"教育",prohibition:"禁则"};

export function WorldlineStart({templates,customRules,snapshots}:{templates:WorldlineTemplate[];customRules:CustomWorldRules[];snapshots:ProfileSnapshot[]}){
  const [availableCustom,setAvailableCustom]=useState(customRules);const choices=useMemo(()=>[...templates.map((item)=>({...item,kind:"template" as const})),...availableCustom.map((item)=>({...item,key:item.id,source:"用户自定义",kind:"custom" as const}))],[templates,availableCustom]);
  const [snapshotId,setSnapshotId]=useState(snapshots.at(-1)?.id??"");const [ruleValue,setRuleValue]=useState(choices[0]?`${choices[0].kind}:${choices[0].id}`:"");const [title,setTitle]=useState("");const [editing,setEditing]=useState(false);const [mappings,setMappings]=useState<WorldMapping[]>(()=>snapshots.at(-1)&&templates[0]?proposeWorldMappings(snapshots.at(-1)!,templates[0].rules):[]);const [error,setError]=useState<string|null>(null);const [status,setStatus]=useState<string|null>(null);const [loading,setLoading]=useState(false);
  const snapshot=snapshots.find((item)=>item.id===snapshotId);const selected=useMemo(()=>choices.find((item)=>`${item.kind}:${item.id}`===ruleValue),[choices,ruleValue]);
  function chooseSnapshot(id:string){setSnapshotId(id);const nextSnapshot=snapshots.find((item)=>item.id===id);if(nextSnapshot&&selected)setMappings(proposeWorldMappings(nextSnapshot,selected.rules));}
  function chooseRules(value:string){setRuleValue(value);const next=choices.find((item)=>`${item.kind}:${item.id}`===value);if(snapshot&&next)setMappings(proposeWorldMappings(snapshot,next.rules));}
  const ready=Boolean(title.trim()&&mappings.length>=2&&mappings.every((item)=>item.status!=="proposed")&&mappings.some((item)=>item.status==="confirmed"&&item.kind==="strength")&&mappings.some((item)=>item.status==="confirmed"&&item.kind==="limitation"));
  async function launch(){if(!snapshot||!selected||!ready)return;setLoading(true);setError(null);setStatus(null);const data=new FormData();data.set("snapshotId",snapshot.id);data.set("ruleKind",selected.kind);data.set("ruleId",selected.id);data.set("title",title);data.set("mappings",JSON.stringify(mappings.map(({sourceProfileItemId,kind,worldAttribute,rationale,status})=>({sourceProfileItemId,kind,worldAttribute,rationale,status}))));const result=await createWorldlineAction(data);setLoading(false);if(!result.ok){setError(result.message);return;}setStatus("世界线已开启。刷新页面即可继续多轮推演。");}
  if(!snapshots.length)return <div className="rounded-[var(--radius-control)] border border-dashed p-5"><p className="font-semibold">需要至少一个真实 Profile 版本</p><p className="mt-2 text-sm text-[var(--text-secondary)]">先在“此刻”确认两项档案内容，其中至少包含一项可映射为限制的真实来源。</p></div>;
  return <section className="grid gap-7" aria-labelledby="worldline-start-heading"><div><p className="text-sm font-semibold text-[var(--brand-primary)]">真实档案 · 只读</p><h2 id="worldline-start-heading" className="mt-2 text-2xl font-semibold">开启一条完整世界线</h2></div>
    <label className="grid max-w-lg gap-2 text-sm font-semibold">选择 Real Self 版本<select value={snapshotId} onChange={(e)=>chooseSnapshot(e.target.value)} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3">{snapshots.map((item)=><option key={item.id} value={item.id}>Profile v{item.versionNumber} · {date(item.capturedAt)}</option>)}</select></label>
    <fieldset className="grid gap-3"><legend className="text-lg font-semibold">选择版本化世界规则</legend><div className="grid gap-3 md:grid-cols-3">{choices.map((item)=><label key={`${item.kind}-${item.id}`} className="grid cursor-pointer gap-2 rounded-[var(--radius-control)] border border-[var(--violet-200)] bg-white p-4 has-[:checked]:ring-2 has-[:checked]:ring-[var(--violet-600)]"><span className="font-semibold"><input className="mr-2" type="radio" checked={ruleValue===`${item.kind}:${item.id}`} onChange={()=>chooseRules(`${item.kind}:${item.id}`)}/>{item.name} · v{item.version} · {item.source}</span><span className="text-xs leading-5 text-[var(--text-secondary)]">{(Object.keys(RULE_LABELS) as Array<keyof WorldRules>).map((key)=>`${RULE_LABELS[key]}：${item.rules[key]}`).join("；")}</span></label>)}</div></fieldset>
    <Button variant="secondary" onClick={()=>setEditing((value)=>!value)}>编辑自定义世界</Button>{editing?<RuleEditor onCreated={(item)=>{setAvailableCustom((items)=>[...items,item]);setRuleValue(`custom:${item.id}`);if(snapshot)setMappings(proposeWorldMappings(snapshot,item.rules));setEditing(false);}}/>:null}
    {selected&&snapshot?<MappingReview mappings={mappings} onChange={setMappings}/>:null}
    <label className="grid max-w-lg gap-2 text-sm font-semibold">世界线名称<input value={title} onChange={(e)=>setTitle(e.target.value)} maxLength={80} className="min-h-11 rounded-[var(--radius-control)] border px-3" placeholder="例如：符文学院的另一条路"/></label>
    {!ready?<p className="text-sm text-[var(--text-secondary)]">请审阅全部映射，并至少确认一项优势与一项限制。</p>:null}{error?<p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] p-3 text-sm text-[var(--danger)]">{error}</p>:null}{status?<p role="status" className="rounded-[var(--radius-control)] bg-[var(--brand-soft)] p-3 text-sm">{status}</p>:null}<Button size="lg" loading={loading} disabled={!ready} onClick={launch}>开启 Worldline</Button>
  </section>;
}
