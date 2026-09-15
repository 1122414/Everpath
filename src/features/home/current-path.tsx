import type { Path } from "@/features/paths/types";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CurrentPath({ path }: { path: Path | null }) {
  const current = path?.stages.find((stage) => stage.id === path.currentStageId);
  return <section className="current-path" aria-labelledby="current-path-heading">
    <p className="hand-underline">当前关注</p>
    <div className="current-path-content">
      <div>
        <h1 id="current-path-heading">{path?.title ?? "从第一条路开始"}</h1>
        <p className="current-path-goal">{path?.goal ?? "记录喜欢的事，走向想要的自己。"}</p>
      </div>
      {path && /吉他|guitar/i.test(path.title) ? <Image src="/art/guitar-watercolor.png" width={300} height={375} alt="" className="path-watercolor" /> : null}
    </div>
    {path?.stages.length ? <ol className="mini-stage-route" aria-label="当前路径阶段">
      {path.stages.map((stage) => <li key={stage.id} aria-current={stage.id === path.currentStageId ? "step" : undefined}>
        <span className="stage-dot" aria-hidden="true" /><span>{stage.title}</span>
      </li>)}
    </ol> : null}
    {path ? <p className="current-stage-caption">当前阶段 · {current?.title ?? "尚未设置"}</p> : null}
    <Link href={path ? `/paths/${path.id}` : "/paths/new"} className="paper-primary-link">
      {path ? "继续这条路" : "建立第一条路径"}<ArrowRight aria-hidden="true" size={24} />
    </Link>
  </section>;
}
