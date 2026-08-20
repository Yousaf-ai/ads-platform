import { DashboardPlaceholder } from "@/components/dashboard/placeholder";

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <DashboardPlaceholder locale={locale} titleKey="analytics" />;
}
