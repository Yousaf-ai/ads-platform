import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Server-side Stripe client. Lazily created from STRIPE_SECRET_KEY. Returns
 * null if Stripe isn't configured (billing/payouts disabled) so callers can
 * degrade gracefully during early dev.
 */
export function getStripe(): Stripe | null {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client = new Stripe(key, {
    typescript: true,
    appInfo: { name: "ads-platform", version: "0.1.0" },
  });
  return client;
}
