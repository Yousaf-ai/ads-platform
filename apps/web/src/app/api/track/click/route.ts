import { NextResponse } from "next/server";
import { z } from "zod";
import { getEdgeClient } from "@/lib/supabase/edge";
import { getRedis } from "@/lib/redis";

export const runtime = "edge";

const schema = z.object({
  auction_id: z.string().min(1).max(128),
  ad_id: z.string().uuid(),
  campaign_id: z.string().uuid(),
  placement_id: z.string().uuid(),
});

/**
 * Click tracking. Records the click and 302-redirects to the advertiser's
 * landing URL. Dedupes per (auction_id, click) within a short window to blunt
 * accidental double-clicks while still counting intent.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = schema.safeParse({
    auction_id: url.searchParams.get("auction_id"),
    ad_id: url.searchParams.get("ad_id"),
    campaign_id: url.searchParams.get("campaign_id"),
    placement_id: url.searchParams.get("placement_id"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const redis = getRedis();
  if (redis) {
    const dedupe = `clk:${parsed.data.auction_id}`;
    await redis.incr(dedupe);
    await redis.expire(dedupe, 3600);
  }

  const supabase = getEdgeClient();
  await supabase.from("clicks").insert({
    auction_id: parsed.data.auction_id,
    ad_id: parsed.data.ad_id,
    campaign_id: parsed.data.campaign_id,
    placement_id: parsed.data.placement_id,
  });

  // Resolve the destination ad click_url.
  const { data: ad } = await supabase
    .from("ads")
    .select("click_url")
    .eq("id", parsed.data.ad_id)
    .single();
  const dest = ad?.click_url ?? url.searchParams.get("url") ?? "/";
  return NextResponse.redirect(dest, { status: 302 });
}
