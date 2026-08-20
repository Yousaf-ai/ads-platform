import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FundWalletForm } from "./fund-form";

export default async function BillingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });

  const profile = await getCurrentProfile();
  let balance = 0;
  let currency = "USD";
  if (profile) {
    const orgId = await ensureOrgForUser(profile);
    const supabase = await getServerClient();
    const { data: wallet } = await supabase
      .from("wallets")
      .select("balance,currency")
      .eq("org_id", orgId)
      .single();
    if (wallet) {
      balance = wallet.balance;
      currency = wallet.currency;
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("billing")}</h1>
      <FundWalletForm balance={balance} />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Spend (last 30 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {currency} — stats appear once campaigns start serving (Week 3).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
