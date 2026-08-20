/**
 * Payout rail abstraction. Stripe Connect covers many countries but not all;
 * for the rest we route payouts through Wise or Payoneer (or a local bank rail).
 *
 * The rail for a publisher's country is chosen from `supported_countries`
 * (stripe_supported → Stripe; otherwise non_stripe_rail → Wise/Payoneer).
 *
 * Each adapter implements `sendPayout`. Adapters are stubbed here with the
 * shape of the real API call; wire the SDKs (wise-business, payoneer) and
 * credentials when onboarding those rails.
 */

export interface PayoutRequest {
  payoutId: string;
  orgId: string;
  amount: number; // minor units
  currency: string;
  destination: {
    // For Stripe: connect account id. For Wise/Payoneer: recipient details.
    type: "stripe" | "wise" | "payoneer";
    ref: string; // stripe_account_id | wise_recipient_id | payoneer_account_id
  };
}

export interface PayoutResult {
  ok: boolean;
  railReference: string | null;
  error?: string;
}

export interface PayoutRail {
  name: "stripe" | "wise" | "payoneer";
  send(req: PayoutRequest): Promise<PayoutResult>;
}

// --- Stripe rail (uses the existing Stripe Connect transfer) ----------------

export function createStripeRail(): PayoutRail {
  return {
    name: "stripe",
    async send(req) {
      // Implementation lives in dashboard/payouts/actions.approvePayoutAction;
      // this adapter is the seam for the dispatcher. Returns a placeholder
      // so the dispatcher can be wired without duplicating Stripe logic.
      return { ok: false, railReference: null, error: "use_stripe_action_path" };
    },
  };
}

// --- Wise (TransferWise) rail ----------------------------------------------

export function createWiseRail(): PayoutRail {
  return {
    name: "wise",
    async send(req) {
      const apiKey = process.env.WISE_API_KEY;
      const profileId = process.env.WISE_PROFILE_ID;
      if (!apiKey || !profileId) {
        return { ok: false, railReference: null, error: "wise_not_configured" };
      }
      // Create a quote + recipient transfer via Wise Business API.
      // POST https://api.wise.com/transfer/v3/profiles/{profileId}/transfers
      // (stubbed — wire `wise-business` SDK and the quote/recipient flow.)
      void req;
      return { ok: false, railReference: null, error: "wise_not_implemented" };
    },
  };
}

// --- Payoneer rail ----------------------------------------------------------

export function createPayoneerRail(): PayoutRail {
  return {
    name: "payoneer",
    async send(req) {
      const apiKey = process.env.PAYONEER_API_KEY;
      const programId = process.env.PAYONEER_PROGRAM_ID;
      if (!apiKey || !programId) {
        return { ok: false, railReference: null, error: "payoneer_not_configured" };
      }
      // Payoneer Payouts API: POST /v3/programs/{programId}/payouts
      // (stubbed — wire Payoneer SDK.)
      void req;
      return { ok: false, railReference: null, error: "payoneer_not_implemented" };
    },
  };
}

/**
 * Pick the rail for a destination. Falls back to Stripe; if the country is
 * not Stripe-supported, uses the configured non-Stripe rail.
 */
export function pickRail(
  destination: PayoutRequest["destination"],
  countrySupport: { stripeSupported: boolean; nonStripeRail: string | null } | null
): PayoutRail {
  if (destination.type !== "stripe" && countrySupport && !countrySupport.stripeSupported) {
    if (countrySupport.nonStripeRail === "wise") return createWiseRail();
    if (countrySupport.nonStripeRail === "payoneer") return createPayoneerRail();
  }
  return createStripeRail();
}
