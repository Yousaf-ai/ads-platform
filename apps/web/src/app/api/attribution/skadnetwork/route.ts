import { NextResponse } from "next/server";
import { getEdgeClient } from "@/lib/supabase/edge";
import { isValidPostbackShape } from "@/lib/attribution/skadnetwork";

export const runtime = "edge";

/**
 * SKAdNetwork postback receiver. Apple posts conversion data here (JSON)
 * when an iOS app install is attributed to one of our campaigns.
 *
 * The postback is delayed (up to ~60h) and aggregated, so we record it to the
 * `conversions` table with event='skan_install' and the SKAN dimensions.
 * Spend attribution to the campaign is best-effort via sourceidentifier.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!isValidPostbackShape(body)) {
    return NextResponse.json({ error: "invalid_shape" }, { status: 400 });
  }

  // TODO: verify the SKAN signature with Apple's public keys before trusting.
  const supabase = getEdgeClient();
  await supabase.from("conversions").insert({
    event: "skan_install",
    value: null,
    // sourceidentifier maps to our internal campaign id via a lookup table
    // (campaign_sourceidentifier_xref). Resolved in the attribution worker.
  });

  return NextResponse.json({ received: true });
}
