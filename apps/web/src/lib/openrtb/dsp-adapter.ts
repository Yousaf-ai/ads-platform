import type { OpenRtbBidRequest, OpenRtbBidResponse } from "./types";

/**
 * DSP bid adapter interface. Each connected DSP/exchange implements this so
 * the auction can solicit bids in parallel (header-bidding style) and pick
 * the highest across our own demand + DSPs.
 */
export interface DspAdapter {
  name: string;
  endpoint: string;
  bid(req: OpenRtbBidRequest, timeoutMs: number): Promise<OpenRtbBidResponse | null>;
}

/**
 * Generic OpenRTB adapter for any DSP that speaks OpenRTB 2.6 over HTTP.
 * Pass the DSP endpoint + an auth header.
 */
export function createOpenRtbDsp(name: string, endpoint: string, authHeader?: string): DspAdapter {
  return {
    name,
    endpoint,
    async bid(req, timeoutMs) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(authHeader ? { authorization: authHeader } : {}),
          },
          body: JSON.stringify(req),
          signal: controller.signal,
        });
        if (!res.ok) return null;
        return (await res.json()) as OpenRtbBidResponse;
      } catch {
        // DSP timed out or errored — treat as no bid so the auction continues.
        return null;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
