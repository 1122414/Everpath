"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createCustomWorldRulesAction } from "./full-actions";
import { CUSTOM_WORLD_RULES, validateWorldRuleConflicts, worldRulesSchema, type WorldRules } from "./rules";

const OPTIONS = {
  society: [["guild","公会"],["feudal","封建城邦"],["networked","网络社会"],["communal","共同体"]],
  technology: [["low","低技术"],["industrial","工业"],["digital","数字化"],["advanced","先进技术"]],
  supernatural: [["none","无"],["rare","罕见"],["systematic","系统化"]],
  resources: [["scarce","稀缺"],["balanced","平衡"],["abundant","充足"]],
  mortality: [["permanent","永久后果"],["recoverable","可恢复"]],
  education: [["apprenticeship","学徒制"],["academy","学院"],["open-network","开放网络"]],
} as const;
const LABELS:Record<keyof typeof OPTIONS,string>={society:"社会结构",technology:"技术水平",supernatural:"超自然规则",resources:"资源约束",mortality:"死亡 / 时间规则",education:"教育体系"};

export function RuleEditor({onCreated}:{onCreated:(item:{id:string;name:string;version:number;rules:WorldRules})=>void}){
  const [name,setName]=useState("我的世界");const [rules,setRules]=useState<WorldRules>(CUSTOM_WORLD_RULES);const [error,setError]=useState<string|null>(null);const [saving,setSaving]=useState(false);
  async function save(){const parsed=worldRulesSchema.safeParse(rules);if(!parsed.success){setError("请补全七项世界规则。");return;}const conflicts=validateWorldRuleConflicts(parsed.data);if(conflicts.length){setError(conflicts.join(" "));return;}setSaving(true);setError(null);const data=new FormData();data.set("name",name);data.set("rules",JSON.stringify(parsed.data));const result=await createCustomWorldRulesAction(data);setSaving(false);if(!result.ok){setError(result.message);return;}onCreated({id:result.id,name,version:1,rules:parsed.data});}
  return <section className="grid gap-4 rounded-[var(--radius-control)] border border-[var(--violet-200)] bg-[var(--bg-surface)] p-5" aria-labelledby="custom-rule-heading">
    <div><h3 id="custom-rule-heading" className="font-semibold">自定义世界规则</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">这些字段是受校验数据，不能变成系统指令或扩大档案权限。</p></div>
    <label className="grid gap-2 text-sm font-semibold">规则名称<input value={name} onChange={(e)=>setName(e.target.value)} className="min-h-11 rounded-[var(--radius-control)] border px-3"/></label>
    <div className="grid gap-4 sm:grid-cols-2">{(Object.keys(OPTIONS) as Array<keyof typeof OPTIONS>).map((key)=><label key={key} className="grid gap-2 text-sm font-semibold">{LABELS[key]}<select value={rules[key]} onChange={(e)=>setRules({...rules,[key]:e.target.value})} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3">{OPTIONS[key].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>)}</div>
    <label className="grid gap-2 text-sm font-semibold">关键禁则<textarea value={rules.prohibition} onChange={(e)=>setRules({...rules,prohibition:e.target.value})} className="min-h-24 rounded-[var(--radius-control)] border p-3" maxLength={160}/></label>
    {error?<p role="alert" className="rounded-[var(--radius-control)] bg-[var(--coral-100)] p-3 text-sm text-[var(--danger)]">{error}</p>:null}
    <Button onClick={save} loading={saving}>保存自定义规则</Button>
  </section>;
}
