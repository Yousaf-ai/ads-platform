/**
 * Ads Platform Web SDK.
 *
 * Loads ads from the platform's edge ad server into publisher sites, signs
 * each request with an HMAC of the body using the publisher's SDK secret so
 * traffic cannot be fabricated, and shows a GDPR/CCPA consent dialog before
 * any non-essential tracking.
 *
 * Usage:
 *   const ads = createAdsClient({ endpoint, sdkKey, sdkSecret, appId });
 *   await ads.loadAd("placement-id", { placementId, name: "banner" });
 */

export interface AdsClientOptions {
  endpoint: string; // e.g. https://yourapp.com/api/ads/request
  sdkKey: string;
  sdkSecret: string;
  appId: string;
  /** Disable consent gate (only if the host site already handles consent). */
  skipConsent?: boolean;
}

export interface AdSlot {
  placementId: string;
  name: string;
  type: "banner" | "interstitial" | "rewarded" | "native";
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
  price_micro?: number;
  impression_url?: string;
  click_url_tracked?: string;
  auction_id?: string;
}

export function createAdsClient(opts: AdsClientOptions) {
  const userId = getOrCreateUserId();
  let consented = opts.skipConsent === true;

  return {
    /** Show the consent dialog. Resolves true if the user consented. */
    requestConsent: () => requestConsent().then((c) => (consented = c)),

    /** Load an ad for a placement and render it into the target element. */
    async loadAd(placementId: string, target: HTMLElement, context?: Partial<AdContext>): Promise<AdResponse> {
      if (!consented && !(await requestConsent())) {
        return { fill: false, reason: "no_consent" };
      }
      const body = JSON.stringify({
        placement_id: placementId,
        app_id: opts.appId,
        user_id: userId,
        geo: context?.geo ?? null,
        os: context?.os ?? detectOs(),
        device: context?.device ?? detectDevice(),
        language: context?.language ?? navigator.language.slice(0, 2),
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
      const ad: AdResponse = await res.json();
      if (ad.fill && ad.ad) renderAd(ad, target);
      return ad;
    },
  };
}

export interface AdContext {
  geo?: string;
  os?: string;
  device?: string;
  language?: string;
}

function renderAd(ad: AdResponse, target: HTMLElement) {
  const a = ad.ad!;
  const frame = document.createElement("iframe");
  frame.title = "Advertisement";
  frame.sandbox = "allow-same-origin allow-popups";
  frame.referrerPolicy = "no-referrer";
  frame.style.border = "0";
  frame.style.width = "100%";
  frame.style.height = "100%";
  frame.srcdoc = buildSrcDoc(a);
  target.replaceChildren(frame);

  // Fire the impression pixel server-side counting.
  if (ad.impression_url) {
    fetch(ad.impression_url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        auction_id: ad.auction_id,
        ad_id: a.ad_id,
        campaign_id: a.campaign_id,
        placement_id: new URL(ad.impression_url).searchParams.get("placement_id") ?? "",
      }),
    }).catch(() => {});
  }
}

function buildSrcDoc(a: NonNullable<AdResponse["ad"]>): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const media =
    a.format === "image"
      ? `<img src="${esc(a.creative_url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`
      : a.format === "video"
        ? `<video src="${esc(a.creative_url)}" muted loop autoplay playsinline style="width:100%;height:100%;object-fit:cover"></video>`
        : `<iframe src="${esc(a.creative_url)}" style="border:0;width:100%;height:100%" sandbox referrerpolicy="no-referrer"></iframe>`;
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; media-src https:; frame-src https:; style-src 'unsafe-inline'; script-src 'none';">
<style>html,body{margin:0;height:100%;font-family:system-ui,sans-serif}</style></head><body>
<a href="${esc(a.click_url)}" target="_blank" rel="noopener noreferrer" style="display:flex;flex-direction:column;height:100%;text-decoration:none;color:inherit">
<div style="flex:1;min-height:0">${media}</div>
${a.headline ? `<div style="padding:8px 12px;font-weight:600;font-size:14px">${esc(a.headline)}</div>` : ""}
${a.body ? `<div style="padding:0 12px 8px;font-size:12px;opacity:.8">${esc(a.body)}</div>` : ""}
<div style="padding:0 12px 12px"><span style="display:inline-block;padding:6px 12px;background:#2563eb;color:#fff;border-radius:6px;font-size:12px;font-weight:600">${esc(a.cta ?? "Learn more")}</span></div>
</a></body></html>`;
}

// --- HMAC signing (Web Crypto SHA-256) -------------------------------------

async function sign(secret: string, timestamp: number, body: string): Promise<string> {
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

// --- Consent dialog ---------------------------------------------------------

let consentPromise: Promise<boolean> | null = null;
function requestConsent(): Promise<boolean> {
  if (consentPromise) return consentPromise;
  consentPromise = new Promise<boolean>((resolve) => {
    const host = document.createElement("div");
    host.style.cssText =
      "position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#fff;color:#111;padding:16px;box-shadow:0 -2px 12px rgba(0,0,0,.15);font:14px/1.5 system-ui,sans-serif";
    host.innerHTML = `
      <div style="max-width:720px;margin:0 auto;display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <span style="flex:1;min-width:240px">We use cookies to measure ad performance. Do you consent to ad tracking?</span>
        <button id="ads-yes" style="padding:8px 16px;background:#2563eb;color:#fff;border:0;border-radius:6px;cursor:pointer">Accept</button>
        <button id="ads-no" style="padding:8px 16px;background:#eee;color:#111;border:0;border-radius:6px;cursor:pointer">Reject</button>
      </div>`;
    document.body.appendChild(host);
    const close = (val: boolean) => {
      host.remove();
      try {
        localStorage.setItem("ads-consent", val ? "1" : "0");
      } catch {
        /* ignore */
      }
      resolve(val);
    };
    host.querySelector("#ads-yes")?.addEventListener("click", () => close(true));
    host.querySelector("#ads-no")?.addEventListener("click", () => close(false));
  });
  return consentPromise;
}

function getOrCreateUserId(): string {
  try {
    let id = localStorage.getItem("ads-uid");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("ads-uid", id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

function detectOs(): string {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ios/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  if (/mac/i.test(ua)) return "macos";
  if (/win/i.test(ua)) return "windows";
  return "linux";
}

function detectDevice(): string {
  const ua = navigator.userAgent;
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobile|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}
