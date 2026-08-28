import Link from "next/link";
import { redirect } from "next/navigation";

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
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
        <Link
          href="/"
          className="text-sm font-semibold tracking-[0.18em] text-[var(--brand-primary)]"
        >
          EVERPATH
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">欢迎回来</h1>
        <p className="mt-2 text-[var(--text-secondary)]">继续记录你正在走的路。</p>
        <div className="mt-8">
          <AuthForm mode="login" returnTo={next} />
        </div>
      </section>
    </main>
  );
}
