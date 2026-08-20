/**
 * IAB Transparency & Consent Framework v2 (TCF v2) consent string handling.
 *
 * A "TC string" is the base64url-encoded consent record produced by a CMP
 * (Consent Management Platform) such as Quantcast, Sourcepoint, or Usercentrics.
 * For the MVP we don't run our own CMP — we read the TC string that the host
 * site/app already collected, and gate non-essential (ad) processing on it.
 *
 * This module parses the core fields we need to decide whether we may:
 *   - serve a personalized ad (purpose 4: selecting basic ads)
 *   - store a user id / frequency-cap (special feature 1: precise geolocation,
 *     and purpose 7: measurement)
 *
 * Full TCF v2 spec: https://github.com/InteractiveAdvertisingBureau/GDPR-TCF
 */

export interface TcfConsent {
  version: number;
  created: Date;
  lastUpdated: Date;
  cmpId: number;
  cmpVersion: number;
  consentScreen: number;
  vendorConsents: Set<number>;
  purposeConsents: Set<number>;
  legitimateInterests: Set<number>;
  specialFeatureOptins: Set<number>;
  publisherCc: boolean;
}

const VENDOR_ID = Number(process.env.TCF_VENDOR_ID ?? 0);

/**
 * Parse a TCF v2 TC string. Returns null if the string is malformed or not a
 * v2 string. This is a minimal parser covering the fields we act on; a full
 * implementation would use the IAB's tclib. For production, swap in
 * `@iabtcf/core` which is the reference implementation.
 */
export function parseTcfString(tc: string): TcfConsent | null {
  try {
    const bits = base64UrlToBits(tc);
    if (readBits(bits, 0, 6) !== 2) return null; // version must be 2

    const vendorConsents = readBitSet(bits, 227, 227 + readBits(bits, 213, 6) * readBits(bits, 219, 8));
    const purposeConsents = readBitSet(bits, 132, 132 + 24);
    const legitimateInterests = readBitSet(bits, 282, 282 + 24);
    const specialFeatureOptins = readBitSet(bits, 78, 78 + 12);

    return {
      version: 2,
      created: new Date(Number(readBits(bits, 6, 36))),
      lastUpdated: new Date(Number(readBits(bits, 42, 72))),
      cmpId: Number(readBits(bits, 72, 78)),
      cmpVersion: Number(readBits(bits, 78, 84)),
      consentScreen: Number(readBits(bits, 84, 90)),
      vendorConsents,
      purposeConsents,
      legitimateInterests,
      specialFeatureOptins,
      publisherCc: readBits(bits, 90, 91) === 1,
    };
  } catch {
    return null;
  }
}

/**
 * Decide whether we may serve a personalized ad and measure, given a parsed
 * TC string and our vendor id. Returns the gating decision + reason codes.
 */
export function evaluateConsent(
  consent: TcfConsent | null,
  opts: { gdprApplies: boolean; vendorId?: number }
): { allowPersonalized: boolean; allowMeasurement: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!opts.gdprApplies) {
    return { allowPersonalized: true, allowMeasurement: true, reasons };
  }
  if (!consent) {
    reasons.push("no_consent_string");
    return { allowPersonalized: false, allowMeasurement: false, reasons };
  }
  const vid = opts.vendorId ?? VENDOR_ID;
  const vendorOk = consent.vendorConsents.has(vid);
  const purpose4 = consent.purposeConsents.has(4); // select basic ads
  const purpose7 = consent.purposeConsents.has(7); // measure
  const legInt7 = consent.legitimateInterests.has(7);

  const allowPersonalized = vendorOk && purpose4;
  if (!vendorOk) reasons.push("vendor_not_consented");
  if (!purpose4) reasons.push("purpose_4_not_consented");
  const allowMeasurement = vendorOk && (purpose7 || legInt7);
  if (!allowMeasurement) reasons.push("purpose_7_not_consented");

  return { allowPersonalized, allowMeasurement, reasons };
}

// --- minimal bit reader helpers --------------------------------------------

function base64UrlToBits(s: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const lookup = new Map<string, number>();
  for (let i = 0; i < alphabet.length; i++) lookup.set(alphabet.charAt(i), i);
  const out: number[] = [];
  for (const ch of s) {
    const v = lookup.get(ch);
    if (v === undefined) continue;
    for (let b = 5; b >= 0; b--) out.push((v >> b) & 1);
  }
  return Uint8Array.from(out);
}

function readBits(bits: Uint8Array, start: number, end: number): number {
  let n = 0;
  for (let i = start; i < end && i < bits.length; i++) {
    n = (n << 1) | (bits[i] ?? 0);
  }
  return n;
}

function readBitSet(bits: Uint8Array, start: number, end: number): Set<number> {
  const set = new Set<number>();
  for (let i = start; i < end && i < bits.length; i++) {
    if (bits[i] === 1) set.add(i - start + 1);
  }
  return set;
}
