import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";

import { AuthForm } from "@/features/auth/auth-form";
import {
  getAuthenticatedUser,
  getCurrentProfile,
} from "@/features/auth/queries";

export default async function SignupPage() {
  const user = await getAuthenticatedUser();
  if (user) {
    const profile = await getCurrentProfile();
    redirect(profile?.onboardingCompleted ? "/now" : "/onboarding");
  }

  return (
    <AuthShell title="从一条路开始。" description="先创建账号，再留下此刻的你。" alternate={{ href: "/login", label: "登录" }}>
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
