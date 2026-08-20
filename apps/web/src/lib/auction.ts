import type { Redis } from "@upstash/redis";

/**
 * Second-price auction among eligible campaigns, with budget pacing and
 * frequency capping backed by Redis. Deterministic ordering (by bid desc,
 * then created_at asc) so auction outcomes are auditable.
 *
 * This is the MVP auction: single demand source (own campaigns), no DSP
 * connections yet (those land in Expansion e4 via OpenRTB).
 */

export interface AuctionCandidate {
  campaign_id: string;
  ad_id: string;
  bid_micro: number; // bid value in CPM micros (per 1000 impressions)
  creative_url: string;
  click_url: string;
  headline: string | null;
  body: string | null;
  cta: string | null;
  format: "image" | "video" | "html5";
  daily_budget_micro: number;
}

export interface AuctionRequest {
  placement_id: string;
  app_id: string;
  floor_cpm_micro: number;
  user_id: string | null;
  geo: string | null;
  os: string | null;
  device: string | null;
  language: string | null;
}

export interface AuctionResult {
  winner: AuctionCandidate | null;
  winning_bid_micro: number; // actual price paid (second-price)
  reason: "ok" | "no_candidates" | "below_floor" | "freq_capped" | "budget_exhausted";
  auction_id: string;
}

const FREQ_CAP_PER_DAY = 5; // max impressions per user per campaign per day

export async function runAuction(
  candidates: AuctionCandidate[],
  req: AuctionRequest,
  redis: Redis | null
): Promise<AuctionResult> {
  const auctionId = cryptoRandomId();
  if (candidates.length === 0) {
    return { winner: null, winning_bid_micro: 0, reason: "no_candidates", auction_id: auctionId };
  }

  // Sort by bid desc, then campaign_id asc for determinism.
  const sorted = [...candidates].sort(
    (a, b) => b.bid_micro - a.bid_micro || a.campaign_id.localeCompare(b.campaign_id)
  );

  for (const c of sorted) {
    if (c.bid_micro < req.floor_cpm_micro) continue;

    // Frequency cap (Redis-backed). Skip if Redis absent (degrade open).
    if (redis && req.user_id) {
      const capped = await isFrequencyCapped(redis, req.user_id, c.campaign_id);
      if (capped) continue;
    }

    // Budget pacing: check remaining daily budget (Redis-backed).
    if (redis) {
      const exhausted = await isBudgetExhausted(redis, c.campaign_id, c.daily_budget_micro);
      if (exhausted) continue;
    }

    // Winner found. Second-price = max(bid of next eligible, floor).
    const secondBid = sorted
      .filter((x) => x.campaign_id !== c.campaign_id && x.bid_micro >= req.floor_cpm_micro)
      .map((x) => x.bid_micro)
      .sort((a, b) => b - a)[0];
    const pricePaid = Math.max(req.floor_cpm_micro, secondBid ?? c.bid_micro);

    // Reserve the spend + bump frequency counters (best-effort).
    if (redis) {
      await reserveSpend(redis, c.campaign_id, pricePaid);
      if (req.user_id) await bumpFrequency(redis, req.user_id, c.campaign_id);
    }

    return {
      winner: c,
      winning_bid_micro: pricePaid,
      reason: "ok",
      auction_id: auctionId,
    };
  }

  // Nothing eligible above floor.
  const below = sorted.every((c) => c.bid_micro < req.floor_cpm_micro);
  return {
    winner: null,
    winning_bid_micro: 0,
    reason: below ? "below_floor" : "freq_capped",
    auction_id: auctionId,
  };
}

async function isFrequencyCapped(redis: Redis, userId: string, campaignId: string): Promise<boolean> {
  const key = `freq:${userId}:${campaignId}`;
  const count = (await redis.incr(key)) as number;
  if (count === 1) await redis.expire(key, 86400); // 24h TTL
  return count > FREQ_CAP_PER_DAY;
}

async function bumpFrequency(redis: Redis, userId: string, campaignId: string): Promise<void> {
  // incr already done in isFrequencyCapped; this is a no-op placeholder for
  // explicit logging if we later separate check vs. increment.
  void redis;
  void userId;
  void campaignId;
}

async function isBudgetExhausted(
  redis: Redis,
  campaignId: string,
  dailyBudgetMicro: number
): Promise<boolean> {
  const key = `spend:${campaignId}:${todayKey()}`;
  const spent = (await redis.incrbyfloat(key, 0)) as number;
  return spent >= dailyBudgetMicro;
}

async function reserveSpend(redis: Redis, campaignId: string, bidMicro: number): Promise<void> {
  const key = `spend:${campaignId}:${todayKey()}`;
  await redis.incrbyfloat(key, bidMicro / 1000); // per-impression share of CPM
  await redis.expire(key, 172800); // 48h TTL
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function cryptoRandomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
