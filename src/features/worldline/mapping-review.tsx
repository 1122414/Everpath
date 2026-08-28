"use client";

import type { WorldMapping } from "./mapping";

export function MappingReview({mappings,onChange}:{mappings:WorldMapping[];onChange:(items:WorldMapping[])=>void}){
  const update=(index:number,patch:Partial<WorldMapping>)=>onChange(mappings.map((item,itemIndex)=>itemIndex===index?{...item,...patch}:item));
  return <section className="grid gap-4" aria-labelledby="mapping-review-heading"><div><h3 id="mapping-review-heading" className="text-xl font-semibold">审核 Reality → World 映射</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">每项都来自选定的只读 Profile。修改或拒绝仅影响这条世界线。</p></div>
    {mappings.map((mapping,index)=><article key={`${mapping.sourceProfileItemId}-${index}`} className="grid gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{mapping.sourceStatement}</p><span className="text-xs font-semibold text-[var(--violet-600)]">仅影响这条世界线</span></div>
      <label className="grid gap-2 text-sm font-semibold">映射类型<select value={mapping.kind} onChange={(e)=>update(index,{kind:e.target.value as WorldMapping["kind"]})} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3"><option value="strength">优势</option><option value="limitation">限制</option></select></label>
      <label className="grid gap-2 text-sm font-semibold">世界能力：{mapping.sourceStatement}<input value={mapping.worldAttribute} onChange={(e)=>update(index,{worldAttribute:e.target.value})} className="min-h-11 rounded-[var(--radius-control)] border px-3"/></label>
      <label className="grid gap-2 text-sm font-semibold">映射理由<textarea value={mapping.rationale} onChange={(e)=>update(index,{rationale:e.target.value})} className="min-h-20 rounded-[var(--radius-control)] border p-3"/></label>
      <div className="flex flex-wrap gap-2"><button type="button" aria-label={`确认映射：${mapping.sourceStatement}`} onClick={()=>update(index,{status:"confirmed"})} className="min-h-11 rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white">{mapping.status==="confirmed"?"已确认":"确认映射"}</button><button type="button" aria-label={`拒绝映射：${mapping.sourceStatement}`} onClick={()=>update(index,{status:"rejected"})} className="min-h-11 rounded-[var(--radius-control)] border px-4 text-sm font-semibold">{mapping.status==="rejected"?"已拒绝":"拒绝"}</button></div>
    </article>)}
  </section>;
}
