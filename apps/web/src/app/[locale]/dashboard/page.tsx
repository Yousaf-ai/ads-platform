import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function DashboardOverview({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const profile = await getCurrentProfile();

  const stats = await loadOverview(profile?.id, profile?.role);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("welcome", { name: profile?.full_name ?? "" })}</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {s.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function loadOverview(_userId: string | undefined, role: string | undefined) {
  // Placeholder stats for Week 1 shell. Real numbers wired in Week 2/3.
  if (role === "advertiser") {
    return [
      { label: "Active campaigns", value: "0" },
      { label: "Spend (30d)", value: "$0.00" },
      { label: "Impressions (30d)", value: "0" },
      { label: "Clicks (30d)", value: "0" },
    ];
  }
  if (role === "publisher") {
    return [
      { label: "Active placements", value: "0" },
      { label: "Revenue (30d)", value: "$0.00" },
      { label: "Impressions (30d)", value: "0" },
      { label: "Pending payout", value: "$0.00" },
    ];
  }
  return [
    { label: "Advertisers", value: "0" },
    { label: "Publishers", value: "0" },
    { label: "Pending reviews", value: "0" },
    { label: "Fraud flags", value: "0" },
  ];
}
