import { cache } from "react";
import { redirect } from "next/navigation";
import type { Profile } from "@ads/shared";
import { getServerClient } from "@/lib/supabase/server";

/**
 * Returns the signed-in user's profile, or null if not signed in.
 * Cached per-request via React `cache`.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (data as Profile | null) ?? null;
});

/**
 * Require a signed-in user. Redirects to the sign-in page of the given locale
 * if not authenticated.
 */
export async function requireUser(locale: string): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/${locale}/sign-in`);
  return profile;
}

/**
 * Require an admin. Redirects to sign-in if not authenticated, or to the
 * dashboard home if authenticated but not an admin.
 */
export async function requireAdmin(locale: string): Promise<Profile> {
  const profile = await requireUser(locale);
  if (profile.role !== "admin") redirect(`/${locale}/dashboard`);
  return profile;
}
