/**
 * Ads Platform React Native SDK.
 *
 * Thin native wrapper around the same edge ad API as the web SDK. Uses the
 * platform's fetch (or a polyfill) to call the ad server, signs requests
 * with the publisher's SDK secret, and surfaces native UI for banner,
 * interstitial, and rewarded ads.
 *
 * For production: implement the native modules (Swift/Kotlin) for SKAdNetwork
 * integration and native interstitial presentation; this TS layer is the
 * shared API surface.
 */

import { Platform } from "react-native";

export interface AdsClientOptions {
  endpoint: string;
  sdkKey: string;
  sdkSecret: string;
  appId: string;
}

export interface AdResponse {
  fill: boolean;
  reason?: string;
  ad?: {
    ad_id: string;
    campaign_id: string;
    format: "image" | "video" | "html5";
    creative_url: string;
    click_url: string;
    headline: string | null;
    body: string | null;
    cta: string | null;
  };
  auction_id?: string;
  impression_url?: string;
  click_url_tracked?: string;
}

export function createAdsClient(opts: AdsClientOptions) {
  const os = Platform.OS; // 'ios' | 'android'
  const device = os === "ios" ? "mobile" : "mobile"; // refine with Dimensions
  return {
    async loadAd(placementId: string): Promise<AdResponse> {
      const body = JSON.stringify({
        placement_id: placementId,
        app_id: opts.appId,
        os,
        device,
        language: null,
      });
      const signature = await sign(opts.sdkSecret, Date.now(), body);
      const res = await fetch(opts.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-ads-sig": signature,
          "x-ads-key": opts.sdkKey,
        },
        body,
      });
      return (await res.json()) as AdResponse;
    },
  };
}

async function sign(secret: string, timestamp: number, body: string): Promise<string> {
  // React Native ships a polyfilled Web Crypto via expo-crypto or the
  // platform's own. For bare RN, use `react-native-get-random-values` +
  // `@noble/hashes` if crypto.subtle is unavailable.
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}:${body}`));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `t=${timestamp}:v1=${hex}`;
}
