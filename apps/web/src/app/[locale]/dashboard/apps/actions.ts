"use server";

import { revalidatePath } from "next/cache";
import { randomBytes, scryptSync } from "crypto";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { z } from "zod";

const registerAppSchema = z.object({
  name: z.string().min(1).max(120),
  platform: z.enum(["web", "ios", "android"]),
  bundleOrDomain: z.string().min(1).max(255),
});

export async function registerAppAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Not signed in" };
  if (profile.role !== "publisher" && profile.role !== "admin") {
    return { error: "Only publishers can register apps" };
  }

  const parsed = registerAppSchema.safeParse({
    name: String(formData.get("name")),
    platform: String(formData.get("platform")),
    bundleOrDomain: String(formData.get("bundleOrDomain")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };

  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();

  // Generate an SDK secret (shown once to the publisher) and store its hash.
  const secret = randomBytes(32).toString("hex");
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(secret, salt, 64).toString("hex");
  const secretHash = `${salt}:${hash}`;

  const { data, error } = await supabase
    .from("publisher_apps")
    .insert({
      org_id: orgId,
      name: parsed.data.name,
      platform: parsed.data.platform,
      bundle_or_domain: parsed.data.bundleOrDomain,
      sdk_secret_hash: secretHash,
    })
    .select("id,sdk_key")
    .single();

  if (error || !data) return { error: "Failed to register app" };

  revalidatePath("/dashboard/apps");
  return { appId: data.id, sdkKey: data.sdk_key, sdkSecret: secret };
}

const placementSchema = z.object({
  appId: z.string().uuid(),
  name: z.string().min(1).max(120),
  type: z.enum(["banner", "interstitial", "rewarded", "native"]),
  floorCpm: z.number().nonnegative().max(1000),
});

export async function createPlacementAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Not signed in" };

  const parsed = placementSchema.safeParse({
    appId: String(formData.get("appId")),
    name: String(formData.get("name")),
    type: String(formData.get("type")),
    floorCpm: Number(formData.get("floorCpm")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };

  const supabase = await getServerClient();
  const { error } = await supabase.from("placements").insert({
    app_id: parsed.data.appId,
    name: parsed.data.name,
    type: parsed.data.type,
    floor_cpm: parsed.data.floorCpm,
  });
  if (error) return { error: "Failed to create placement" };

  revalidatePath("/dashboard/placements");
  return { ok: true };
}
