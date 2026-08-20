"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Admin only");
  return profile;
}

export async function approveCampaignAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const supabase = await getServerClient();
  await supabase.from("campaigns").update({ status: "active" }).eq("id", id);
  await supabase.from("audit_log").insert({
    action: "campaign.approved",
    target_type: "campaign",
    target_id: id,
    metadata: {},
  });
  revalidatePath("/dashboard/moderation");
}

export async function rejectCampaignAction(formData: FormData) {
  const profile = await requireAdmin();
  const id = String(formData.get("id"));
  const reason = String(formData.get("reason") ?? "policy_violation");
  const supabase = await getServerClient();
  await supabase.from("campaigns").update({ status: "rejected" }).eq("id", id);
  await supabase.from("audit_log").insert({
    actor_id: profile.id,
    action: "campaign.rejected",
    target_type: "campaign",
    target_id: id,
    metadata: { reason },
  });
  revalidatePath("/dashboard/moderation");
}

export async function approveAppAction(formData: FormData) {
  const profile = await requireAdmin();
  const id = String(formData.get("id"));
  const supabase = await getServerClient();
  await supabase.from("publisher_apps").update({ status: "approved" }).eq("id", id);
  await supabase.from("audit_log").insert({
    actor_id: profile.id,
    action: "app.approved",
    target_type: "publisher_app",
    target_id: id,
    metadata: {},
  });
  revalidatePath("/dashboard/moderation");
}

export async function rejectAppAction(formData: FormData) {
  const profile = await requireAdmin();
  const id = String(formData.get("id"));
  const reason = String(formData.get("reason") ?? "policy_violation");
  const supabase = await getServerClient();
  await supabase.from("publisher_apps").update({ status: "rejected" }).eq("id", id);
  await supabase.from("audit_log").insert({
    actor_id: profile.id,
    action: "app.rejected",
    target_type: "publisher_app",
    target_id: id,
    metadata: { reason },
  });
  revalidatePath("/dashboard/moderation");
}

export async function queuePayoutAction(formData: FormData) {
  const profile = await requireAdmin();
  const orgId = String(formData.get("orgId"));
  const amount = Number(formData.get("amount"));
  const currency = String(formData.get("currency") ?? "USD");
  const periodStart = String(formData.get("periodStart"));
  const periodEnd = String(formData.get("periodEnd"));
  if (!orgId || !amount || amount < 5000) {
    return { error: "Minimum payout is $50 (5000 minor units)" };
  }
  const supabase = await getServerClient();
  await supabase.from("payouts").insert({
    org_id: orgId,
    amount,
    currency,
    status: "in_review",
    period_start: periodStart,
    period_end: periodEnd,
  });
  await supabase.from("audit_log").insert({
    actor_id: profile.id,
    action: "payout.queued",
    target_type: "organization",
    target_id: orgId,
    metadata: { amount, currency },
  });
  revalidatePath("/dashboard/moderation");
  return { ok: true };
}
