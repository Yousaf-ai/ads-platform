import { NextResponse } from "next/server";
import { z } from "zod";

import { getEdgeClient } from "@/lib/supabase/edge";
import { getRedis } from "@/lib/redis";
import { verifyRequest } from "@/lib/crypto/hmac";
import { runAuction, type AuctionCandidate, type AuctionRequest } from "@/lib/auction";

export const runtime = "edge";

const requestSchema = z.object({
  placement_id: z.string().uuid(),
  app_id: z.string().uuid(),
  user_id: z.string().max(128).optional(),
  geo: z.string().length(2).optional(),
  os: z.string().max(16).optional(),
  device: z.string().max(16).optional(),
  language: z.string().length(2).optional(),
});

/**
 * Ad serving endpoint. Called by the SDK in publisher apps/sites.
 *
 * Flow:
 *  1. Verify the HMAC signature header (X-Ads-Sig) against the placement's
 *     app SDK secret so traffic can't be fabricated.
 *  2. Load the placement + its floor.
 *  3. Fetch eligible campaigns/ads (approved, active, targeting match).
 *  4. Run a second-price auction with pacing + frequency capping (Redis).
 *  5. Return the winning ad payload (or a no-fill response).
 *
 * Impressions and clicks are counted server-side via /api/track/* to avoid
 * client-only counting abuse.
 */
export async function POST(request: Request) {
  const body = await request.text();
  let parsed: z.infer<typeof requestSchema>;
  try {
    parsed = requestSchema.parse(JSON.parse(body));
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const signature = request.headers.get("x-ads-sig");

  // Supabase lookup of placement + app (service role for speed; RLS would
  // require a session we don't have on the edge ad path).
  const supabase = getEdgeClient();

  const { data: placement } = await supabase
    .from("placements")
    .select("id,app_id,floor_cpm,is_active")
    .eq("id", parsed.placement_id)
    .single();
  if (!placement || !placement.is_active) {
    return NextResponse.json({ fill: false, reason: "no_placement" });
  }

  // Verify SDK signature against the app's secret hash. We store a hash; for
  // the MVP we keep the plaintext secret in env-mapped KV. (Week 4 hardening
  // rotates keys and moves secrets to Supabase Vault.)
  const { data: app } = await supabase
    .from("publisher_apps")
    .select("id,sdk_key,sdk_secret_hash,status")
    .eq("id", placement.app_id)
    .single();
  if (!app || app.status !== "approved") {
    return NextResponse.json({ fill: false, reason: "app_not_approved" });
  }

  // For MVP, the SDK secret is sent via env (SDK_SECRET_<app_id>) so we can
  // verify without storing plaintext in the DB. If no secret is configured,
  // we skip verification in dev but reject in production.
  const secretEnv = process.env[`SDK_SECRET_${app.id}`];
  if (process.env.NODE_ENV === "production") {
    if (!secretEnv || !(await verifyRequest(secretEnv, signature, body))) {
      return NextResponse.json({ fill: false, reason: "bad_signature" }, { status: 401 });
    }
  }

  // Eligible campaigns: approved ads on active campaigns, targeting match.
  const { data: ads } = await supabase
    .from("ads")
    .select(
      "id,campaign_id,format,creative_url,click_url,headline,body,cta,campaigns!inner(id,daily_budget,bid_strategy,target_cpc,target_cpm,status)"
    )
    .eq("status", "approved")
    .eq("campaigns.status", "active");

  const candidates: AuctionCandidate[] = (ads ?? [])
    .filter((a) => {
      const c = a.campaigns as unknown as {
        id: string;
        daily_budget: number;
        bid_strategy: string;
        target_cpc: number | null;
        target_cpm: number | null;
        status: string;
      };
      return c.status === "active";
    })
    .map((a) => {
      const c = a.campaigns as unknown as {
        id: string;
        daily_budget: number;
        bid_strategy: string;
        target_cpc: number | null;
        target_cpm: number | null;
      };
      const bidMicro =
        c.bid_strategy === "cpm" ? (c.target_cpm ?? 0) * 1000 : (c.target_cpc ?? 0) * 1000;
      return {
        campaign_id: c.id,
        ad_id: a.id,
        bid_micro: bidMicro,
        creative_url: a.creative_url,
        click_url: a.click_url,
        headline: a.headline,
        body: a.body,
        cta: a.cta,
        format: a.format,
        daily_budget_micro: c.daily_budget * 1_000_000,
      };
    });

  // TODO: filter candidates by targeting_rules vs parsed geo/os/device/language.

  const auctionReq: AuctionRequest = {
    placement_id: parsed.placement_id,
    app_id: parsed.app_id,
    floor_cpm_micro: placement.floor_cpm * 1_000_000,
    user_id: parsed.user_id ?? null,
    geo: parsed.geo ?? null,
    os: parsed.os ?? null,
    device: parsed.device ?? null,
    language: parsed.language ?? null,
  };

  const result = await runAuction(candidates, auctionReq, getRedis());

  if (!result.winner) {
    return NextResponse.json({ fill: false, reason: result.reason });
  }

  return NextResponse.json({
    fill: true,
    auction_id: result.auction_id,
    ad: {
      ad_id: result.winner.ad_id,
      campaign_id: result.winner.campaign_id,
      format: result.winner.format,
      creative_url: result.winner.creative_url,
      click_url: result.winner.click_url,
      headline: result.winner.headline,
      body: result.winner.body,
      cta: result.winner.cta,
    },
    price_micro: result.winning_bid_micro,
    impression_url: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/api/track/impression?auction_id=${result.auction_id}`,
    click_url_tracked: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/api/track/click?auction_id=${result.auction_id}&ad_id=${result.winner.ad_id}`,
  });
}
