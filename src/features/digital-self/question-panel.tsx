"use client";
import Link from "next/link";
import { useState,useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requestDigitalSelfAnswer } from "./api-client";
import { PROFILE_CLASSIFICATION_LABELS } from "./types";
import type { DigitalSelfAnswer,DigitalSelfQuestionEvidence } from "./question-schema";

function href(item:DigitalSelfQuestionEvidence){if(item.type==="record")return "/life";if(item.type==="path")return `/paths/${item.id}`;return "/now";}
export function QuestionPanel(){
 const [question,setQuestion]=useState("");const [result,setResult]=useState<{answer:DigitalSelfAnswer;evidence:DigitalSelfQuestionEvidence[]}|null>(null);const [error,setError]=useState(false);const [pending,startTransition]=useTransition();
 function submit(){setError(false);startTransition(async()=>{try{const response=await requestDigitalSelfAnswer(question);setResult(response);}catch{setError(true);}});}
 return <section className="grid gap-5" aria-labelledby="digital-self-question-heading">
  <div><p className="text-sm font-semibold text-[var(--brand-primary)]">Digital Self · 只依据你的记录</p><h2 id="digital-self-question-heading" className="mt-2 text-2xl font-semibold">我是怎么变成这样的？</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">每条主要观察都必须打开到真实来源；证据不足时会直接说明。</p></div>
  <form action={submit} className="grid gap-3"><Textarea label="问 Digital Self" value={question} onChange={(event)=>setQuestion(event.target.value)} maxLength={500} required/><div><Button type="submit" loading={pending}>{error?"重试回答":"依据我的记录回答"}</Button></div></form>
  {error?<p role="alert" className="text-sm text-[var(--danger)]">回答暂时无法生成，问题已保留，请重试。</p>:null}
  {result?<div className="grid gap-5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
   <p className="text-lg leading-8">{result.answer.summary}</p>
   {result.answer.observations.map((observation,index)=><article key={`${observation.statement}-${index}`} className="grid gap-2 rounded-[var(--radius-control)] bg-[var(--bg-surface-soft)] p-4"><div className="flex flex-wrap gap-2 text-xs font-semibold"><span>{PROFILE_CLASSIFICATION_LABELS[observation.classification]}</span><span>不确定性：{observation.uncertainty==="low"?"低":observation.uncertainty==="meaningful"?"存在明显不确定性":"高"}</span></div><p>{observation.statement}</p><div className="grid gap-1">{observation.evidenceIndexes.map((sourceIndex)=>{const source=result.evidence[sourceIndex];return <Link key={`${source.type}-${source.id}`} href={href(source)} className="text-sm underline underline-offset-4">证据：{source.label}</Link>;})}</div></article>)}
   {result.answer.conflicts.length?<div className="grid gap-2"><h3 className="font-semibold">冲突证据</h3>{result.answer.conflicts.map((conflict)=><p key={conflict.description}>{conflict.description}</p>)}</div>:null}
   {result.answer.missingEvidence?<p className="rounded-[var(--radius-control)] border border-[var(--border-strong)] p-4">还缺少：{result.answer.missingEvidence}</p>:null}
   {result.answer.diagnosticBoundary?<p className="rounded-[var(--radius-control)] border border-[var(--warning)] p-4">{result.answer.diagnosticBoundary}</p>:null}
   <Link href="/now" className="text-sm font-semibold underline underline-offset-4">发现不准确？回到档案或关系中纠正</Link>
  </div>:null}
 </section>;
}
