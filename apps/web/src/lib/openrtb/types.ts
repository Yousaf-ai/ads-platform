/**
 * OpenRTB 2.6 type subset for outbound (supply) and inbound (demand) bid
 * requests/responses. Used to connect the platform to DSPs/exchanges for
 * fill (when our own demand is thin) and to sell our inventory.
 *
 * Full spec: https://iabtechlab.com/wp-content/uploads/2022/10/OpenRTB-2.6.pdf
 * This is a minimal subset; extend as needed.
 */

// --- Bid request (platform → DSP) -----------------------------------------

export interface OpenRtbBidRequest {
  id: string;
  imp: OpenRtbImpression[];
  site?: OpenRtbSite;
  app?: OpenRtbApp;
  device: OpenRtbDevice;
  user?: OpenRtbUser;
  at: 1 | 2; // 1 = first price, 2 = second price
  tmax: number; // max response time ms
  regs?: { gdpr?: 0 | 1; coppa?: 0 | 1 };
  ext?: Record<string, unknown>;
}

export interface OpenRtbImpression {
  id: string;
  banner?: { w: number; h: number; pos?: number };
  video?: { mimes: string[]; w?: number; h?: number; minduration?: number; maxduration?: number };
  instl?: 0 | 1; // interstitial
  tagid?: string; // placement id
  bidfloor?: number; // CPM floor
  bidfloorcur?: string;
  secure?: 0 | 1;
  ext?: Record<string, unknown>;
}

export interface OpenRtbSite {
  id: string;
  name: string;
  domain: string;
  page: string;
  cat?: string[];
}

export interface OpenRtbApp {
  id: string;
  name: string;
  bundle: string;
  storeurl?: string;
  cat?: string[];
}

export interface OpenRtbDevice {
  ua?: string;
  ip: string;
  geo?: string; // country ISO-2
  os?: string;
  devicetype?: number; // 1 mobile, 2 tablet, 4 desktop
  ifa?: string; // IDFA/GAID when available + consent
  language?: string;
}

export interface OpenRtbUser {
  id?: string;
  consent?: string; // TCF v2 string
}

// --- Bid response (DSP → platform) ----------------------------------------

export interface OpenRtbBidResponse {
  id: string;
  seatbid: OpenRtbSeatBid[];
  cur?: string;
}

export interface OpenRtbSeatBid {
  seat?: string;
  bid: OpenRtbBid[];
}

export interface OpenRtbBid {
  id: string;
  impid: string;
  price: number; // CPM bid
  adm: string; // ad markup (HTML/VAST)
  adid?: string;
  adomain?: string[];
  iurl?: string; // impression tracking
  cid?: string;
  crid?: string;
  nurl?: string; // win notice URL
  ext?: Record<string, unknown>;
}

/**
 * Build an OpenRTB bid request from an internal ad request. Used to solicit
 * bids from connected DSPs when our own demand can't fill a placement.
 */
export function buildBidRequest(input: {
  placementId: string;
  floorCpm: number;
  deviceIp: string;
  geo?: string;
  os?: string;
  deviceType?: number;
  ua?: string;
  bundle?: string;
  domain?: string;
  consent?: string;
  gdpr?: boolean;
}): OpenRtbBidRequest {
  return {
    id: cryptoRandomId(),
    at: 2,
    tmax: 100,
    imp: [
      {
        id: input.placementId,
        tagid: input.placementId,
        bidfloor: input.floorCpm,
        bidfloorcur: "USD",
        banner: { w: 320, h: 50 },
      },
    ],
    app: input.bundle ? { id: input.bundle, bundle: input.bundle, name: input.bundle } : undefined,
    site: input.domain ? { id: input.domain, name: input.domain, domain: input.domain, page: input.domain } : undefined,
    device: {
      ip: input.deviceIp,
      geo: input.geo,
      os: input.os,
      devicetype: input.deviceType,
      ua: input.ua,
      language: undefined,
    },
    user: input.consent ? { consent: input.consent } : undefined,
    regs: input.gdpr ? { gdpr: 1 } : undefined,
  };
}

function cryptoRandomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
