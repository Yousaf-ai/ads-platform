"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { createCampaignSchema } from "@/lib/validation";

export async function createCampaignAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Not signed in" };
  if (profile.role !== "advertiser" && profile.role !== "admin") {
    return { error: "Only advertisers can create campaigns" };
  }

  const parsed = createCampaignSchema.safeParse({
    name: String(formData.get("name")),
    objective: String(formData.get("objective")),
    bidStrategy: String(formData.get("bidStrategy")),
    targetCpc: formData.get("targetCpc") ? Number(formData.get("targetCpc")) : undefined,
    targetCpm: formData.get("targetCpm") ? Number(formData.get("targetCpm")) : undefined,
    dailyBudget: Number(formData.get("dailyBudget")),
    lifetimeBudget: formData.get("lifetimeBudget")
      ? Number(formData.get("lifetimeBudget"))
      : undefined,
    currency: String(formData.get("currency") ?? "USD"),
    startAt: formData.get("startAt") ? String(formData.get("startAt")) : undefined,
    endAt: formData.get("endAt") ? String(formData.get("endAt")) : undefined,
    geo: parseList(formData.get("geo")),
    os: parseList(formData.get("os")),
    device: parseList(formData.get("device")),
    language: parseList(formData.get("language")),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();

  const { bidStrategy, targetCpc, targetCpm, dailyBudget, lifetimeBudget, currency, startAt, endAt, objective, name, geo, os, device, language } =
    parsed.data;

  const { data: campaign, error } = await supabase
    .from("campaigns")
    .insert({
      org_id: orgId,
      name,
      objective,
      bid_strategy: bidStrategy,
      target_cpc: targetCpc ?? null,
      target_cpm: targetCpm ?? null,
      daily_budget: dailyBudget,
      lifetime_budget: lifetimeBudget ?? null,
      currency,
      start_at: startAt ? new Date(startAt).toISOString() : null,
      end_at: endAt ? new Date(endAt).toISOString() : null,
      created_by: profile.id,
      status: "draft",
    })
    .select("id")
    .single();

  if (error || !campaign) return { error: "Failed to create campaign" };

  // Persist targeting rules (one row per dimension that has values).
  const rules = [
    { dimension: "geo", values: geo },
    { dimension: "os", values: os },
    { dimension: "device", values: device },
    { dimension: "language", values: language },
  ].filter((r) => r.values.length > 0);

  if (rules.length > 0) {
    await supabase.from("targeting_rules").insert(
      rules.map((r) => ({
        campaign_id: campaign.id,
        dimension: r.dimension,
        operator: "in",
        values: r.values,
      }))
    );
  }

  revalidatePath("/dashboard/campaigns");
  return { campaignId: campaign.id };
}

function parseList(value: FormDataEntryValue | null): string[] {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
