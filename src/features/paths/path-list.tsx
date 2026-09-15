"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Search, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PathCard } from "./path-card";
import { PATH_STATUS_LABELS, PATH_STATUSES, type Path, type PathStatus } from "./types";

const PAGE_SIZE = 6;

export function PathList({ paths }: { paths: Path[] }) {
  const [status, setStatus] = useState<PathStatus>("active");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const filtered = paths.filter(path => path.status === status && (path.title + " " + path.goal).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return <div className="path-directory">
    <div className="path-directory-toolbar">
      <div role="tablist" aria-label="路径状态" className="paper-tabs">
        {PATH_STATUSES.map((value, index) => <button key={value} type="button" role="tab" id={`path-tab-${value}`} aria-selected={value === status} aria-controls="path-results"
          tabIndex={status === value ? 0 : -1}
          onKeyDown={event => {
            const next = event.key === "ArrowRight" ? (index + 1) % PATH_STATUSES.length : event.key === "ArrowLeft" ? (index + PATH_STATUSES.length - 1) % PATH_STATUSES.length : event.key === "Home" ? 0 : event.key === "End" ? PATH_STATUSES.length - 1 : null;
            if (next !== null) {
              event.preventDefault(); setStatus(PATH_STATUSES[next]); setPage(1);
              (event.currentTarget.parentElement?.children[next] as HTMLElement)?.focus();
            }
          }}
          onClick={() => { setStatus(value); setPage(1); }}>{PATH_STATUS_LABELS[value]} <span>{paths.filter(path => path.status === value).length}</span></button>)}
      </div>
      <label className="path-search"><Search size={20} aria-hidden="true" /><input type="search" aria-label="搜索路径" placeholder="搜索路径…" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
    </div>
    <div role="tabpanel" id="path-results" aria-labelledby={`path-tab-${status}`} tabIndex={0}>
      {visible.length ? <div className="path-rows">{visible.map(path => <PathCard key={path.id} path={path} />)}</div> :
        <div className="paper-empty"><Sun size={34} aria-hidden="true" /><h2>{paths.length ? "没有找到匹配的路径" : "还没有 Path"}</h2><p>{paths.length ? "换一个关键词，或看看其他状态下的路径。" : "从一个真实目标开始，把它拆成属于你的阶段，而不是套用统一进度。"}</p>{!paths.length ? <Link href="/paths/new" className="paper-primary-link">建立第一条路径 <ArrowRight aria-hidden="true" /></Link> : null}</div>}
    </div>
    {paths.length ? <footer className="directory-pagination">
      <Link href="/paths/new" className="paper-primary-link">建立路径 <ArrowRight aria-hidden="true" /></Link>
      <div className="flex items-center gap-3"><Button variant="ghost" aria-label="上一页" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ArrowLeft size={18} /></Button><span aria-live="polite">第 {currentPage} / {pageCount} 页</span><Button variant="ghost" aria-label="下一页" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}><ArrowRight size={18} /></Button></div>
    </footer> : null}
  </div>;
}
