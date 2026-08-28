import { redirect } from "next/navigation";

import { OnboardingForm } from "@/features/auth/onboarding-form";
import {
  getAuthenticatedUser,
  getCurrentProfile,
} from "@/features/auth/queries";

export default async function OnboardingPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const profile = await getCurrentProfile();
  if (profile?.onboardingCompleted) redirect("/now");

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-xl rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-10">
        <p className="text-sm font-semibold tracking-[0.18em] text-[var(--brand-primary)]">
          第一步
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">留下此刻的你</h1>
        <p className="mt-3 leading-7 text-[var(--text-secondary)]">
          昵称是必填项，其余内容可以以后再补。Everpath 不会替你判断人生阶段。
        </p>
        <div className="mt-8">
          <OnboardingForm
            initialValues={{
              nickname: profile?.nickname,
              lifeStage: profile?.lifeStage ?? undefined,
              currentSelf: profile?.currentSelf ?? undefined,
            }}
          />
        </div>
      </section>
    </main>
  );
}
