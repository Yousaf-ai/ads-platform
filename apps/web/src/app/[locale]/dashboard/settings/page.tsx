import { DashboardPlaceholder } from "@/components/dashboard/placeholder";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <DashboardPlaceholder locale={locale} titleKey="settings" />;
}
