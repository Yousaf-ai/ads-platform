import { getEdgeClient } from "@/lib/supabase/edge";

export interface CountrySupport {
  code: string;
  stripeSupported: boolean;
  nonStripeRail: string | null;
  gdpr: boolean;
  dsa: boolean;
  adTax: boolean;
  enabled: boolean;
}

/**
 * Look up whether a country is enabled for the platform. Cached lightly via
 * the edge client. Returns null if the country is not in the table.
 *
 * Used by signup and the ad server to gate traffic from countries that are
 * not yet cleared for launch.
 */
export async function getCountrySupport(code: string): Promise<CountrySupport | null> {
  if (code.length !== 2) return null;
  const supabase = getEdgeClient();
  const { data } = await supabase
    .from("supported_countries")
    .select("code,stripe_supported,non_stripe_rail,gdpr,dsa,ad_tax,enabled")
    .eq("code", code.toUpperCase())
    .single();
  if (!data) return null;
  return {
    code: data.code,
    stripeSupported: data.stripe_supported,
    nonStripeRail: data.non_stripe_rail,
    gdpr: data.gdpr,
    dsa: data.dsa,
    adTax: data.ad_tax,
    enabled: data.enabled,
  };
}
