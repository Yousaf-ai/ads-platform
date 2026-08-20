/**
 * Apple SKAdNetwork (SKAN 4.0) types and helpers for iOS app-install ads.
 *
 * On iOS, user-level attribution is not available for most users (IDFA opt-in
 * ~25%). SKAdNetwork returns delayed, aggregated postbacks with limited
 * dimensions. This module models the postback and the ad signature inputs.
 *
 * Flow:
 *   1. Ad server returns an ad payload including skadn: { version, sourceapp_id,
 *      sourceidentifier, skadnetwork_id, nonce, fidelitytype, fidelityparameters }.
 *   2. The publisher's app calls SKAdNetwork.startImpression / endImpression
 *      with that payload, then SKAdNetwork.registerAppForAdNetworkAttribution
 *      on install.
 *   3. Apple sends a postback to our server (the ad network) with the
 *      conversion data. We record it and attribute the install to the
 *      campaign (best-effort, aggregated, delayed up to ~60h).
 *
 * Spec: https://developer.apple.com/documentation/storekit/skadnetwork
 */

export interface SkAdNetworkPayload {
  version: "4.0" | "3.0" | "2.2";
  sourceapp_id: string; // publisher app id (the app showing the ad)
  sourceidentifier: string; // 4-digit campaign id (SKAN 4.0)
  skadnetwork_id: string; // our ad network id (registered with Apple)
  nonce: string;
  fidelitytype: "Confirmation" | "Open" | "Other";
  fidelityparameters?: Record<string, string>;
  signature: string;
}

export interface SkadnPostback {
  version: string;
  "ad-network-id": string;
  "ad-campaign-id": number;
  "source-app-id": string;
  "app-store-item-identifier": string; // advertiser app
  "conversion-value"?: number;
  "redownload"?: boolean;
  "fidelity-type"?: number;
  "postback-sequence-index"?: number;
  "did-win"?: boolean;
}

/**
 * Validate the basic shape of an SKAdNetwork postback. Full signature
 * verification requires Apple's public keys + the SKAN signature scheme —
 * implemented in `verifySkadnSignature` (stubbed here; use Apple's reference
 * verification in production).
 */
export function isValidPostbackShape(p: unknown): p is SkadnPostback {
  if (typeof p !== "object" || p === null) return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o["ad-network-id"] === "string" &&
    typeof o["ad-campaign-id"] === "number" &&
    typeof o["source-app-id"] === "string" &&
    typeof o["app-store-item-identifier"] === "string"
  );
}

/** Map a SKAN conversion value (0–63) to an event label using the configured CV schema. */
export function conversionValueLabel(cv: number, schema: Record<number, string>): string {
  return schema[cv] ?? `cv_${cv}`;
}
