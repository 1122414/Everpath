import { AiPathFlow } from "@/features/paths/ai-path-flow";
import { listOfficialTemplates } from "@/features/templates/queries";
import { TemplatePicker } from "@/features/templates/template-picker";

export default async function NewPathPage() {
  const templates = await listOfficialTemplates();

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">建立一条新的路径</h1>
      <p className="mt-3 leading-7 text-[var(--text-secondary)]">
        先写下目标，再由 AI 起草或完全手动设置阶段。所有内容都可在确认前修改。
      </p>
      <div className="mx-auto mt-8 max-w-3xl">
        <AiPathFlow />
      </div>
      <details className="mt-12 paper-disclosure">
        <summary>从已有模板开始</summary>
        <div className="pt-6">
        <TemplatePicker templates={templates} />
        </div>
      </details>
    </div>
  );
}
