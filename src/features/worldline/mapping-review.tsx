"use client";

import type { WorldMapping } from "./mapping";

export function MappingReview({mappings,onChange}:{mappings:WorldMapping[];onChange:(items:WorldMapping[])=>void}){
  const update=(index:number,patch:Partial<WorldMapping>)=>onChange(mappings.map((item,itemIndex)=>itemIndex===index?{...item,...patch}:item));
  return <section className="grid gap-3" aria-labelledby="mapping-review-heading"><div><p className="text-xs font-semibold text-[var(--brand-primary)]">真实档案 · 只读</p><h3 id="mapping-review-heading" className="mt-1 text-xl font-semibold">现实映射</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">逐项确认；改动只属于这条世界线。</p></div>
    {mappings.map((mapping,index)=><article key={`${mapping.sourceProfileItemId}-${index}`} className="grid gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-surface-soft)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs text-[var(--text-secondary)]">{mapping.kind==="strength"?"优势":"限制"} · Real Self</p><p className="mt-1 font-semibold">{mapping.sourceStatement}</p><p className="mt-1 text-sm text-[var(--violet-600)]">→ {mapping.worldAttribute}</p></div><span className="text-xs font-semibold text-[var(--violet-600)]">仅影响这条世界线</span></div>
      <details><summary className="cursor-pointer text-sm font-semibold text-[var(--text-secondary)]">调整映射</summary><div className="mt-3 grid gap-3">
        <label className="grid gap-2 text-sm font-semibold">映射类型<select value={mapping.kind} onChange={(e)=>update(index,{kind:e.target.value as WorldMapping["kind"]})} className="min-h-11 rounded-[var(--radius-control)] border bg-white px-3"><option value="strength">优势</option><option value="limitation">限制</option></select></label>
        <label className="grid gap-2 text-sm font-semibold">世界能力：{mapping.sourceStatement}<input value={mapping.worldAttribute} onChange={(e)=>update(index,{worldAttribute:e.target.value})} className="min-h-11 rounded-[var(--radius-control)] border px-3"/></label>
        <label className="grid gap-2 text-sm font-semibold">映射理由<textarea value={mapping.rationale} onChange={(e)=>update(index,{rationale:e.target.value})} className="min-h-20 rounded-[var(--radius-control)] border p-3"/></label>
      </div></details>
      <div className="flex flex-wrap gap-2"><button type="button" aria-label={`确认映射：${mapping.sourceStatement}`} onClick={()=>update(index,{status:"confirmed"})} className="min-h-10 rounded-[var(--radius-control)] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white">{mapping.status==="confirmed"?"已确认":"确认"}</button><button type="button" aria-label={`拒绝映射：${mapping.sourceStatement}`} onClick={()=>update(index,{status:"rejected"})} className="min-h-10 rounded-[var(--radius-control)] border px-4 text-sm font-semibold">{mapping.status==="rejected"?"已拒绝":"拒绝"}</button></div>
    </article>)}
  </section>;
}
