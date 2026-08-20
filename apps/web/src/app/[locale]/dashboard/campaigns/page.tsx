import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateCampaignForm } from "./create-form";

export default async function CampaignsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const profile = await getCurrentProfile();
  const campaigns = profile ? await loadCampaigns(profile) : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("campaigns")}</h1>
      <CreateCampaignForm />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("campaigns")}</CardTitle>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tCommon("empty")}</p>
          ) : (
            <ul className="divide-y">
              {campaigns.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-muted-foreground">
                    {c.status} · {c.daily_budget} {c.currency}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function loadCampaigns(profile: NonNullable<Awaited<ReturnType<typeof getCurrentProfile>>>) {
  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("campaigns")
    .select("id,name,status,daily_budget,currency")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Array<{
    id: string;
    name: string;
    status: string;
    daily_budget: number;
    currency: string;
  }>;
}
