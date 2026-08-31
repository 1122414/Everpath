import { PersonalOpenAiKeyForm } from "@/features/settings/personal-openai-key-form";
import { getPersonalOpenAiCredentialStatus } from "@/features/settings/actions";

export default async function SettingsPage() {
  const status = await getPersonalOpenAiCredentialStatus();

  return (
    <section className="mx-auto grid max-w-4xl gap-5">
      <header className="grid gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          设置
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">管理只属于你的 AI 连接。</p>
      </header>
      <PersonalOpenAiKeyForm initialStatus={status} />
    </section>
  );
}
