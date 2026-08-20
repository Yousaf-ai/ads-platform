import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";
import { getServiceClient } from "@/lib/supabase/server";

/**
 * Stripe webhook. Verifies the signature, then on `checkout.session.completed`
 * credits the advertiser's prepaid wallet with the paid amount (minor units).
 *
 * Uses the service-role client (bypasses RLS) because webhooks run server-side
 * with no user session. The org_id/wallet_id come from checkout metadata we
 * set ourselves, so the source is trusted.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "stripe_unavailable" }, { status: 503 });

  const sig = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, secret);
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_signature", detail: (err as Error).message },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orgId = session.metadata?.org_id;
    const walletId = session.metadata?.wallet_id;
    const amount = session.amount_total ?? 0;
    if (orgId && walletId && amount > 0) {
      const supabase = getServiceClient();
      // Atomic increment of the wallet balance.
      const { error } = await supabase.rpc("increment_wallet_balance", {
        w_id: walletId,
        delta: amount,
      });
      if (error) {
        // Fallback: read-modify-write if the RPC isn't present.
        const { data: wallet } = await supabase
          .from("wallets")
          .select("balance")
          .eq("id", walletId)
          .single();
        if (wallet) {
          await supabase
            .from("wallets")
            .update({ balance: wallet.balance + amount })
            .eq("id", walletId);
        }
      }
      await supabase.from("invoices").insert({
        org_id: orgId,
        stripe_invoice_id: session.payment_intent as string,
        amount,
        currency: (session.currency ?? "usd").toUpperCase() as never,
        status: "paid",
      });
      await supabase.from("audit_log").insert({
        actor_id: null,
        action: "wallet.funded",
        target_type: "wallet",
        target_id: walletId,
        metadata: { amount, stripe_session: session.id },
      });
    }
  }

  return NextResponse.json({ received: true });
}
