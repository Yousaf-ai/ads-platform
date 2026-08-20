"use server";

import { revalidatePath } from "next/cache";
import type Stripe from "stripe";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe/server";

/**
 * Create (or reuse) a Stripe Connect Express account for the publisher's org
 * and return an onboarding link. Stripe handles KYC; we store the account id
 * and poll/sync capability status via the webhook.
 */
export async function startConnectOnboardingAction() {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Not signed in" };
  if (profile.role !== "publisher" && profile.role !== "admin") {
    return { error: "Only publishers can onboard for payouts" };
  }

  const stripe = getStripe();
  if (!stripe) return { error: "Payments not configured" };

  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();

  const { data: existing } = await supabase
    .from("connect_accounts")
    .select("stripe_account_id")
    .eq("org_id", orgId)
    .single();

  let accountId = existing?.stripe_account_id;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: "express",
      capabilities: {
        transfers: { requested: true },
      },
      metadata: { org_id: orgId },
    });
    accountId = account.id;
    await supabase.from("connect_accounts").insert({
      org_id: orgId,
      stripe_account_id: accountId,
    });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const link = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${appUrl}/dashboard/payouts?refresh=1`,
    return_url: `${appUrl}/dashboard/payouts?done=1`,
    type: "onboarding" as Stripe.AccountLinkCreateParams.Type,
  });

  revalidatePath("/dashboard/payouts");
  return { url: link.url };
}

/**
 * Admin approves a pending payout and triggers a Stripe transfer to the
 * publisher's Connect account. Requires step-up admin context (enforced by
 * RLS + the admin role check here).
 */
export async function approvePayoutAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") return;

  const stripe = getStripe();
  if (!stripe) return;

  const payoutId = String(formData.get("payoutId"));
  const supabase = await getServerClient();

  const { data: payout } = await supabase
    .from("payouts")
    .select("id,org_id,amount,currency,status")
    .eq("id", payoutId)
    .single();
  if (!payout || payout.status !== "in_review") return;

  const { data: connect } = await supabase
    .from("connect_accounts")
    .select("stripe_account_id,payouts_enabled")
    .eq("org_id", payout.org_id)
    .single();
  if (!connect || !connect.payouts_enabled) return;

  const transfer = await stripe.transfers.create({
    amount: payout.amount,
    currency: (payout.currency as string).toLowerCase(),
    destination: connect.stripe_account_id,
    metadata: { payout_id: payout.id, org_id: payout.org_id },
  });

  await supabase
    .from("payouts")
    .update({ status: "paid", stripe_transfer_id: transfer.id, approved_by: profile.id })
    .eq("id", payout.id);

  await supabase.from("audit_log").insert({
    actor_id: profile.id,
    action: "payout.approved",
    target_type: "payout",
    target_id: payout.id,
    metadata: { amount: payout.amount, transfer: transfer.id },
  });

  revalidatePath("/dashboard/moderation");
}
