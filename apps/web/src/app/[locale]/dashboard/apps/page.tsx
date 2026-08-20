import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterAppForm } from "./register-form";

export default async function AppsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const profile = await getCurrentProfile();
  const apps = profile ? await loadApps(profile) : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("apps")}</h1>
      <RegisterAppForm />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("apps")}</CardTitle>
        </CardHeader>
        <CardContent>
          {apps.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tCommon("empty")}</p>
          ) : (
            <ul className="divide-y">
              {apps.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.platform} · {a.bundle_or_domain}
                    </p>
                  </div>
                  <span className="text-muted-foreground">{a.status}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function loadApps(profile: NonNullable<Awaited<ReturnType<typeof getCurrentProfile>>>) {
  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("publisher_apps")
    .select("id,name,platform,bundle_or_domain,status")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Array<{
    id: string;
    name: string;
    platform: string;
    bundle_or_domain: string;
    status: string;
  }>;
}
