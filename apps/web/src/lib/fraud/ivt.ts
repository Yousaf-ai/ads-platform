/**
 * Third-party Invalid Traffic (IVT) integration interface.
 *
 * The MVP fraud rules (`lib/fraud.ts`) catch obvious patterns. At scale,
 * integrate a specialist (Integral Ad Science, DoubleVerify, or Pixalate) for
 * sophisticated bot-farm / device-farm detection. Each vendor implements this
 * interface; the ad serving pipeline calls `scoreTraffic` and blocks/flags
 * responses above the threshold.
 *
 * Onboarding a vendor:
 *   - Sign the vendor agreement; obtain API credentials.
 *   - Set env (e.g. IAS_API_KEY) and implement the adapter.
 *   - Wire `scoreTraffic` into the impression/click pipeline (batched for cost).
 */

export interface IvtVerdict {
  ivtScore: number; // 0..1, 0 = clean, 1 = certainly invalid
  ivtType: string | null; // 'bot' | 'datacenter' | 'hijacked' | 'proxy' | null
  vendor: 'ias' | 'doubleverify' | 'pixalate';
}

export interface IvtRequest {
  ip: string;
  ua: string;
  placementId: string;
  publisherOrgId: string;
}

export interface IvtProvider {
  name: IvtVerdict['vendor'];
  scoreTraffic(req: IvtRequest): Promise<IvtVerdict>;
}

/** IAS adapter stub — wire the IAS Prebid/Server-to-Server API. */
export function createIasProvider(): IvtProvider {
  return {
    name: 'ias',
    async scoreTraffic(_req) {
      const apiKey = process.env.IAS_API_KEY;
      if (!apiKey) return { ivtScore: 0, ivtType: null, vendor: 'ias' };
      // POST https://api.integralads.com/ivt/score with the request.
      return { ivtScore: 0, ivtType: null, vendor: 'ias' };
    },
  };
}

/** DoubleVerify adapter stub. */
export function createDoubleVerifyProvider(): IvtProvider {
  return {
    name: 'doubleverify',
    async scoreTraffic(_req) {
      const apiKey = process.env.DV_API_KEY;
      if (!apiKey) return { ivtScore: 0, ivtType: null, vendor: 'doubleverify' };
      return { ivtScore: 0, ivtType: null, vendor: 'doubleverify' };
    },
  };
}

/** Pixalate adapter stub. */
export function createPixalateProvider(): IvtProvider {
  return {
    name: 'pixalate',
    async scoreTraffic(_req) {
      const apiKey = process.env.PIXALATE_API_KEY;
      if (!apiKey) return { ivtScore: 0, ivtType: null, vendor: 'pixalate' };
      return { ivtScore: 0, ivtType: null, vendor: 'pixalate' };
    },
  };
}

/** Block threshold — traffic above this is flagged and advertiser spend refunded. */
export const IVT_BLOCK_THRESHOLD = 0.7;
