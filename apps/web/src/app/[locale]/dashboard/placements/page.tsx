import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreatePlacementForm } from "./create-form";

export default async function PlacementsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const profile = await getCurrentProfile();
  const { apps, placements } = profile ? await loadData(profile) : { apps: [], placements: [] };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("placements")}</h1>
      <CreatePlacementForm apps={apps} />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("placements")}</CardTitle>
        </CardHeader>
        <CardContent>
          {placements.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tCommon("empty")}</p>
          ) : (
            <ul className="divide-y">
              {placements.map((p) => {
                const app = apps.find((a) => a.id === p.app_id);
                return (
                  <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {app?.name ?? "—"} · {p.type} · floor {p.floor_cpm}
                      </p>
                    </div>
                    <span className="text-muted-foreground">{p.is_active ? "active" : "paused"}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function loadData(profile: NonNullable<Awaited<ReturnType<typeof getCurrentProfile>>>) {
  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();
  const { data: apps } = await supabase
    .from("publisher_apps")
    .select("id,name")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  const appIds = (apps ?? []).map((a) => a.id);
  const { data: placements } =
    appIds.length > 0
      ? await supabase
          .from("placements")
          .select("id,app_id,name,type,floor_cpm,is_active")
          .in("app_id", appIds)
          .order("created_at", { ascending: false })
      : { data: [] };
  return {
    apps: (apps ?? []) as Array<{ id: string; name: string }>,
    placements: (placements ?? []) as Array<{
      id: string;
      app_id: string;
      name: string;
      type: string;
      floor_cpm: number;
      is_active: boolean;
    }>,
  };
}
