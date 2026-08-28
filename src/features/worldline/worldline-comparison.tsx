import { compareWorldlineViews, type WorldlineComparisonView } from "./comparison";

export function WorldlineComparisonPanel({left,right}:{left:WorldlineComparisonView;right:WorldlineComparisonView}){
  const comparison=compareWorldlineViews(left,right);const sections=[["规则差异",comparison.ruleDifferences],["真实映射差异",comparison.mappingDifferences],["结果差异",comparison.stateDifferences]] as const;
  return <section className="grid gap-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-white p-5" aria-labelledby="comparison-heading"><div><p className="text-sm font-semibold text-[var(--brand-primary)]">{comparison.sourceSummary}</p><h3 id="comparison-heading" className="mt-1 text-xl font-semibold">结构化对比</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">这里只解释来源、规则、选择和状态差异，不评判哪条世界线更好。</p></div>{sections.map(([label,items])=><div key={label}><h4 className="font-semibold">{label}</h4>{items.length?<ul className="mt-2 grid gap-2 text-sm text-[var(--text-secondary)]">{items.map((item)=><li key={item}>{item}</li>)}</ul>:<p className="mt-2 text-sm text-[var(--text-secondary)]">此部分没有差异。</p>}</div>)}</section>;
}
