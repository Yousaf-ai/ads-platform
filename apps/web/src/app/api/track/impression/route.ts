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
 * Impression tracking. Server-side counting only — the SDK fires this when an
 * ad is rendered. Dedupes per (auction_id) via Redis to prevent inflation.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const redis = getRedis();
  if (redis) {
    const dedupe = `imp:${parsed.data.auction_id}`;
    const seen = (await redis.incr(dedupe)) as number;
    if (seen > 1) {
      return NextResponse.json({ ok: true, deduped: true });
    }
    await redis.expire(dedupe, 3600);
  }

  const supabase = getEdgeClient();
  await supabase.from("impressions").insert({
    auction_id: parsed.data.auction_id,
    ad_id: parsed.data.ad_id,
    campaign_id: parsed.data.campaign_id,
    placement_id: parsed.data.placement_id,
  });

  return NextResponse.json({ ok: true });
}
