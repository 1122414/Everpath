import Image from "next/image";

export function LifePathVisual() {
  return <section aria-label="Everpath 产品界面示例" className="landing-example">
    <div className="landing-example-body">
      <div><h2 className="text-3xl font-semibold sm:text-4xl">示例路径</h2><p className="mt-4 text-[var(--text-secondary)]">把喜欢的歌，弹给自己听。</p></div>
      <Image src="/art/guitar-watercolor.png" width={260} height={330} alt="" className="landing-guitar" />
    </div>
    <ol className="mini-stage-route" aria-label="示例路径阶段">
      {["初识琴弦", "自如弹唱", "随心而奏"].map((title, index) =>
        <li key={title} aria-current={index === 1 ? "step" : undefined}><span className="stage-dot" aria-hidden="true" /><span>{title}</span></li>)}
    </ol>
  </section>;
}
