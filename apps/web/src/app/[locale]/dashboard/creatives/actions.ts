"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { createCreativeSchema } from "@/lib/validation";

const ALLOWED_IMAGE = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const ALLOWED_VIDEO = ["video/mp4", "video/webm"];
const MAX_BYTES = 5 * 1024 * 1024; // 5MB cap for MVP

export async function uploadCreativeAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Not signed in" };
  if (profile.role !== "advertiser" && profile.role !== "admin") {
    return { error: "Only advertisers can upload creatives" };
  }

  const campaignId = String(formData.get("campaignId") ?? "");
  const format = String(formData.get("format") ?? "image") as "image" | "video" | "html5";
  const clickUrl = String(formData.get("clickUrl") ?? "");
  const headline = String(formData.get("headline") ?? "");
  const body = String(formData.get("body") ?? "");
  const cta = String(formData.get("cta") ?? "");
  const file = formData.get("file") as File | null;

  if (!file || file.size === 0) return { error: "No file provided" };
  if (file.size > MAX_BYTES) return { error: "File too large (max 5MB)" };

  const mime = file.type;
  const allowed = format === "image" ? ALLOWED_IMAGE : format === "video" ? ALLOWED_VIDEO : [];
  if (format !== "html5" && !allowed.includes(mime)) {
    return { error: `Unsupported file type: ${mime}` };
  }
  // html5 creatives: reject — MVP only supports image/video uploads; HTML5
  // must be hosted at a URL supplied directly. (No arbitrary JS upload.)
  if (format === "html5") return { error: "HTML5 creatives require a hosted URL" };

  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();

  // Verify the campaign belongs to the user's org (RLS also enforces this).
  const { data: campaign } = await supabase
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("org_id", orgId)
    .single();
  if (!campaign) return { error: "Campaign not found" };

  // Upload to Supabase Storage (private bucket; signed URLs served later).
  const path = `${orgId}/${campaignId}/${crypto.randomUUID()}-${file.name}`;
  const { error: upErr } = await supabase.storage
    .from("creatives")
    .upload(path, file, { contentType: mime, upsert: false });
  if (upErr) return { error: "Upload failed" };

  const { data: pub } = supabase.storage.from("creatives").getPublicUrl(path);
  const creativeUrl = pub.publicUrl;

  const parsed = createCreativeSchema.safeParse({
    campaignId,
    format,
    creativeUrl,
    clickUrl,
    headline: headline || undefined,
    body: body || undefined,
    cta: cta || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };

  const { error } = await supabase.from("ads").insert({
    campaign_id: campaignId,
    format,
    creative_url: creativeUrl,
    click_url: clickUrl,
    headline: headline || null,
    body: body || null,
    cta: cta || null,
    status: "pending_review",
  });
  if (error) return { error: "Failed to save creative" };

  revalidatePath("/dashboard/creatives");
  return { ok: true };
}

export async function listCampaignsForUserAction() {
  const profile = await getCurrentProfile();
  if (!profile) return [];
  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("campaigns")
    .select("id,name")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Array<{ id: string; name: string }>;
}
