import { redirect } from "next/navigation";

import { createServerClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  nickname: string;
  lifeStage: string | null;
  currentSelf: string | null;
  onboardingCompleted: boolean;
};

export async function getAuthenticatedUser() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id,nickname,life_stage,current_self,onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    nickname: data.nickname,
    lifeStage: data.life_stage,
    currentSelf: data.current_self,
    onboardingCompleted: data.onboarding_completed,
  };
}

export async function requireCompletedProfile() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const profile = await getCurrentProfile();
  if (!profile?.onboardingCompleted) redirect("/onboarding");

  return profile;
}
