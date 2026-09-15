import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";

import { AuthForm } from "@/features/auth/auth-form";
import {
  getAuthenticatedUser,
  getCurrentProfile,
} from "@/features/auth/queries";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const user = await getAuthenticatedUser();
  if (user) {
    const profile = await getCurrentProfile();
    redirect(profile?.onboardingCompleted ? "/now" : "/onboarding");
  }

  return (
    <AuthShell title="欢迎回来。" description="继续在万径，走向你想去的地方。" alternate={{ href: "/signup", label: "注册" }}>
      <AuthForm mode="login" returnTo={next} />
    </AuthShell>
  );
}
