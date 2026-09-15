import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";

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
    <AuthShell title="留下此刻的你" description="昵称是必填项，其余内容可以以后再补。Everpath 不会替你判断人生阶段。">
          <OnboardingForm
            initialValues={{
              nickname: profile?.nickname,
              lifeStage: profile?.lifeStage ?? undefined,
              currentSelf: profile?.currentSelf ?? undefined,
            }}
          />
    </AuthShell>
  );
}
