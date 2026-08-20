import { Redis } from "@upstash/redis";

let client: Redis | null = null;

/**
 * Upstash Redis client (REST). Used for budget pacing, frequency capping, and
 * rate limiting on the ad serving endpoint. Returns null when not configured so
 * the ad server can degrade (serve without pacing) rather than fail hard.
 */
export function getRedis(): Redis | null {
  if (client) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  client = new Redis({ url, token });
  return client;
}
