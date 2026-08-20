import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";
import { getServiceClient } from "@/lib/supabase/server";

/**
 * Stripe Connect webhook. Syncs Express account capability status so the
 * dashboard can show whether a publisher is payout-ready (KYC complete).
 *
 * Configure this endpoint in the Stripe dashboard under Connect settings,
 * separate from the billing webhook. Signs are verified with the webhook
 * secret.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "stripe_unavailable" }, { status: 503 });

  const sig = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return NextResponse.json({ error: "missing_signature" }, { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, secret);
  } catch (err) {
    return NextResponse.json({ error: "invalid_signature", detail: (err as Error).message }, { status: 400 });
  }

  const supabase = getServiceClient();

  switch (event.type) {
    case "account.updated": {
      const account = event.data.object as Stripe.Account;
      await supabase
        .from("connect_accounts")
        .update({
          charges_enabled: account.charges_enabled,
          payouts_enabled: account.payouts_enabled,
          details_submitted: account.details_submitted,
          country: account.country ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq("stripe_account_id", account.id);
      break;
    }
    case "transfer.created":
    case "transfer.reversed": {
      // Transfer lifecycle is reflected on the payouts row when admin approves.
      // Log for audit.
      const transfer = event.data.object as Stripe.Transfer;
      await supabase.from("audit_log").insert({
        actor_id: null,
        action: `transfer.${event.type}`,
        target_type: "transfer",
        target_id: transfer.id,
        metadata: { amount: transfer.amount, currency: transfer.currency },
      });
      break;
    }
  }

  return NextResponse.json({ received: true });
}
