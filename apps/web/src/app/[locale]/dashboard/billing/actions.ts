"use server";

import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe/server";
import { fundWalletSchema } from "@/lib/validation";

export async function fundWalletAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Not signed in" };

  const stripe = getStripe();
  if (!stripe) return { error: "Payments not configured" };

  const parsed = fundWalletSchema.safeParse({
    amount: Number(formData.get("amount")),
    currency: String(formData.get("currency") ?? "USD"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };

  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();

  const { data: wallet } = await supabase
    .from("wallets")
    .select("id,currency")
    .eq("org_id", orgId)
    .single();
  if (!wallet) return { error: "Wallet not found" };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: parsed.data.currency.toLowerCase(),
          unit_amount: parsed.data.amount,
          product_data: { name: "Ad credit" },
        },
        quantity: 1,
      },
    ],
    metadata: { org_id: orgId, wallet_id: wallet.id },
    success_url: `${appUrl}/dashboard/billing?funded=1`,
    cancel_url: `${appUrl}/dashboard/billing?canceled=1`,
  });

  if (!session.url) return { error: "Failed to create checkout session" };
  return { url: session.url };
}
