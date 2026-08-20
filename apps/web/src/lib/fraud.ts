import type { Redis } from "@upstash/redis";

/**
 * MVP fraud rules engine. Runs on every impression/click event (or batched)
 * to score invalid traffic. Flags are written to `fraud_flags` for admin
 * review and, for high-severity cases, the spend is auto-refunded to the
 * advertiser (handled by the spend ledger in Week 4 hardening).
 *
 * Rules implemented here (day-one set from the plan):
 *  - Per-IP velocity: too many impressions/clicks from one IP in a window.
 *  - Impossible click: a click recorded before/within 1ms of its impression.
 *  - Geo mismatch: click geo differs from impression geo.
 *  - Bot signatures: known user-agent fragments.
 */

const IP_VELOCITY_LIMIT = 600; // per IP per 10 minutes
const IMPOSSIBLE_CLICK_MS = 1; // click within 1ms of impression
const BOT_UA_FRAGMENTS = [
  "headless",
  "phantom",
  "selenium",
  "webdriver",
  "python-requests",
  "curl/",
  "bot/",
];

export interface FraudInput {
  ip: string;
  ua: string;
  event: "impression" | "click";
  auction_id: string;
  placement_id: string;
  publisher_org_id: string;
  impression_geo?: string | null;
  click_geo?: string | null;
  impression_ts?: number;
  click_ts?: number;
}

export interface FraudVerdict {
  flagged: boolean;
  severity: "low" | "medium" | "high";
  reasons: string[];
}

export async function evaluateFraud(input: FraudInput, redis: Redis | null): Promise<FraudVerdict> {
  const reasons: string[] = [];

  // Bot UA
  if (hasBotUa(input.ua)) reasons.push("bot_ua");

  // IP velocity (Redis-backed)
  if (redis) {
    const key = `ipvel:${input.ip}:${input.event}`;
    const count = (await redis.incr(key)) as number;
    if (count === 1) await redis.expire(key, 600);
    if (count > IP_VELOCITY_LIMIT) reasons.push("ip_velocity");
  }

  // Impossible click (click before/within 1ms of impression)
  if (input.event === "click" && input.impression_ts && input.click_ts) {
    if (input.click_ts - input.impression_ts <= IMPOSSIBLE_CLICK_MS) {
      reasons.push("impossible_click");
    }
  }

  // Geo mismatch
  if (
    input.event === "click" &&
    input.impression_geo &&
    input.click_geo &&
    input.impression_geo !== input.click_geo
  ) {
    reasons.push("geo_mismatch");
  }

  if (reasons.length === 0) return { flagged: false, severity: "low", reasons };

  const severity =
    reasons.includes("bot_ua") || reasons.includes("impossible_click") ? "high" : "medium";

  return { flagged: true, severity, reasons };
}

function hasBotUa(ua: string): boolean {
  const lower = ua.toLowerCase();
  return BOT_UA_FRAGMENTS.some((f) => lower.includes(f));
}
