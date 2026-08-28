import { AiPathFlow } from "@/features/paths/ai-path-flow";

export default function NewPathPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-semibold text-[var(--brand-primary)]">立径</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">建立一条新的 Path</h1>
      <p className="mt-3 leading-7 text-[var(--text-secondary)]">
        先写下目标，再由 AI 起草或完全手动设置阶段。所有内容都可在确认前修改。
      </p>
      <div className="mt-8">
        <AiPathFlow />
      </div>
    </div>
  );
}
