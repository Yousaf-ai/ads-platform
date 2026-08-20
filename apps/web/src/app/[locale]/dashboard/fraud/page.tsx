import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function FraudPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });

  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") {
    return <p className="text-sm text-muted-foreground">Admin only.</p>;
  }

  const supabase = await getServerClient();
  const { data: flags } = await supabase
    .from("fraud_flags")
    .select("id,subject_type,subject_id,reason,severity,resolved,created_at")
    .eq("resolved", false)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("fraud")}</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Open fraud flags</CardTitle>
        </CardHeader>
        <CardContent>
          {(flags ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No open flags.</p>
          ) : (
            <ul className="divide-y text-sm">
              {(flags ?? []).map((f) => (
                <li key={f.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{f.reason}</p>
                    <p className="text-xs text-muted-foreground">
                      {f.subject_type}:{f.subject_id} · {f.severity}
                    </p>
                  </div>
                  <span className="text-muted-foreground">{new Date(f.created_at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
