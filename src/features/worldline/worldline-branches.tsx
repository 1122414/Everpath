import type { WorldlineBranchView } from "./full-queries";

export function WorldlineBranches({branches,selectedId,onSelect}:{branches:WorldlineBranchView[];selectedId:string;onSelect:(id:string)=>void}){
  return <section className="grid gap-3" aria-labelledby="branches-heading"><h3 id="branches-heading" className="text-lg font-semibold">分支</h3><ul role="tree" aria-label="世界线分支" className="grid gap-2">{branches.map((branch)=><li role="treeitem" aria-selected={branch.id===selectedId} key={branch.id} className={branch.parentBranchId?"ml-5 border-l border-[var(--violet-200)] pl-3":""}><button type="button" onClick={()=>onSelect(branch.id)} className="w-full rounded-[var(--radius-control)] border bg-white p-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2"><span className="font-semibold">{branch.label}</span><span className="ml-2 text-[var(--text-secondary)]">{branch.currentSequence} 个后续节点</span></button></li>)}</ul></section>;
}
