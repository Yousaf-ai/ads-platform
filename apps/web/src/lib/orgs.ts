import { cache } from "react";
import type { Profile } from "@ads/shared";
import { getServerClient } from "@/lib/supabase/server";

/**
 * Returns the user's first organization, creating a personal org + wallet if
 * none exists. Advertisers/publishes need an org to own campaigns/apps and a
 * wallet to hold prepaid balance. Cached per-request.
 */
export const ensureOrgForUser = cache(async (profile: Profile) => {
  const supabase = await getServerClient();

  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", profile.id)
    .limit(1)
    .single();

  if (membership?.org_id) return membership.org_id;

  // Create a personal org + membership + wallet.
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .insert({
      name: profile.full_name ?? profile.email,
      default_currency: profile.default_currency,
      country: profile.country,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (orgErr || !org) throw new Error("Failed to create organization");

  await supabase.from("org_members").insert({
    org_id: org.id,
    user_id: profile.id,
    role: "owner",
  });

  await supabase.from("wallets").insert({
    org_id: org.id,
    balance: 0,
    currency: profile.default_currency,
  });

  return org.id as string;
});
