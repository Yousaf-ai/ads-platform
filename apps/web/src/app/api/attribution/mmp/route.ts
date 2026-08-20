import { NextResponse } from "next/server";
import { z } from "zod";
import { getEdgeClient } from "@/lib/supabase/edge";

export const runtime = "edge";

/**
 * Mobile Measurement Partner (MMP) S2S postback receiver.
 *
 * Advertisers who run app-install campaigns through AppsFlyer, Adjust, or
 * Kochava point their MMP postbacks here so we can attribute installs to the
 * campaigns we served. The MMP sends the click id we generated at click time,
 * which we join back to the campaign.
 *
 * Configure in the MMP dashboard:
 *   AppsFlyer: https://yourapp.com/api/attribution/mmp?click_id={clickid}&event={eventname}
 *   Adjust:    https://yourapp.com/api/attribution/mmp?s2s=true&event_token=...
 *
 * Each MMP has a slightly different payload; we accept the common fields and
 * normalize. For production, add per-MMP adapters (AppsFlyer, Adjust, Kochava).
 */
const mmpSchema = z.object({
  click_id: z.string().min(1).max(128).optional(),
  event: z.string().min(1).max(64),
  app_id: z.string().max(128).optional(),
  value: z.number().nonnegative().optional(),
  mmp: z.enum(["appsflyer", "adjust", "kochava"]).optional(),
});

export async function POST(request: Request) {
  const url = new URL(request.url);
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // MMPs sometimes send form-encoded or query-only postbacks; fall back to query.
  }
  const merged = { ...body, ...Object.fromEntries(url.searchParams) };
  const parsed = mmpSchema.safeParse({
    click_id: merged.click_id ?? merged.clickid ?? merged["click-id"],
    event: merged.event ?? merged.eventname ?? "install",
    app_id: merged.app_id ?? merged.appid,
    value: merged.value ? Number(merged.value) : undefined,
    mmp: merged.mmp,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  const supabase = getEdgeClient();
  await supabase.from("conversions").insert({
    click_id: parsed.data.click_id ?? null,
    event: parsed.data.event,
    value: parsed.data.value ?? null,
  });

  return NextResponse.json({ received: true });
}

export async function GET(request: Request) {
  // Some MMPs use GET postbacks.
  return POST(request);
}
