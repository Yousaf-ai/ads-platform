import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Shared placeholder for dashboard sub-routes that ship in later weeks.
 * Renders a titled card so the Week 1 sidebar is fully navigable.
 */
export async function DashboardPlaceholder({
  locale,
  titleKey,
}: {
  locale: string;
  titleKey: string;
}) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(titleKey as never)}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{tCommon("empty")}</p>
      </CardContent>
    </Card>
  );
}
