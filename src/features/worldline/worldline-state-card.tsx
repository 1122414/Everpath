import type { WorldlineState } from "./state";

export function WorldlineStateCard({state}:{state:WorldlineState}){
  const groups=[["能力",state.abilities],["限制",state.limitations],["资产",state.assets],["关键选择",state.majorChoices]] as const;
  return <section className="grid gap-4 rounded-[var(--radius-card)] border border-[var(--violet-200)] bg-[var(--violet-100)] p-5" aria-labelledby="fiction-state-heading"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--violet-600)]">虚构世界状态</p><h3 id="fiction-state-heading" className="mt-1 text-xl font-semibold">{state.identity}</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">{state.worldTime} · 第 {state.turn} 轮</p></div>{groups.map(([label,items])=><div key={label}><h4 className="text-sm font-semibold">{label}</h4><p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{items.length?items.join("、"):"尚无"}</p></div>)}<div><h4 className="text-sm font-semibold">关系</h4><ul className="mt-1 grid gap-1 text-sm text-[var(--text-secondary)]">{state.relationships.map((item)=><li key={item.name}>{item.name} · {item.status==="trusted"?"信任":item.status==="strained"?"紧张":"新关系"}</li>)}</ul></div></section>;
}
