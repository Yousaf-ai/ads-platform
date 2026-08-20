import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConnectOnboarding } from "./connect-form";

export default async function PayoutsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });

  const profile = await getCurrentProfile();
  let connectStatus = { connected: false, payoutsEnabled: false, detailsSubmitted: false };
  let payouts: Array<{ id: string; amount: number; currency: string; status: string; created_at: string }> = [];

  if (profile) {
    const orgId = await ensureOrgForUser(profile);
    const supabase = await getServerClient();
    const { data: connect } = await supabase
      .from("connect_accounts")
      .select("stripe_account_id,payouts_enabled,details_submitted")
      .eq("org_id", orgId)
      .single();
    if (connect) {
      connectStatus = {
        connected: true,
        payoutsEnabled: connect.payouts_enabled,
        detailsSubmitted: connect.details_submitted,
      };
    }
    const { data } = await supabase
      .from("payouts")
      .select("id,amount,currency,status,created_at")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .limit(20);
    payouts = (data ?? []) as typeof payouts;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("payouts")}</h1>
      <ConnectOnboarding status={connectStatus} />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payout history</CardTitle>
        </CardHeader>
        <CardContent>
          {payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No payouts yet. Revenue accrues as your placements serve ads; payouts run Net-30.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {payouts.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3">
                  <span>{new Date(p.created_at).toLocaleDateString()}</span>
                  <span>${(p.amount / 100).toFixed(2)} {p.currency}</span>
                  <span className="text-muted-foreground">{p.status}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
