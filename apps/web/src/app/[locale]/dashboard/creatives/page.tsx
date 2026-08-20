import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { ensureOrgForUser } from "@/lib/orgs";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreativePreview } from "@/components/ads/creative-preview";
import { CreativeUploader } from "./uploader";

export default async function CreativesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const profile = await getCurrentProfile();
  const creatives = profile ? await loadCreatives(profile) : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("creatives")}</h1>
      <CreativeUploader />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("creatives")}</CardTitle>
        </CardHeader>
        <CardContent>
          {creatives.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tCommon("empty")}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {creatives.map((c) => (
                <div key={c.id} className="space-y-2">
                  <CreativePreview
                    format={c.format}
                    creativeUrl={c.creative_url}
                    clickUrl={c.click_url}
                    headline={c.headline}
                    body={c.body}
                    cta={c.cta}
                  />
                  <p className="text-xs text-muted-foreground">
                    {c.format} · {c.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function loadCreatives(profile: NonNullable<Awaited<ReturnType<typeof getCurrentProfile>>>) {
  const orgId = await ensureOrgForUser(profile);
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("ads")
    .select(
      "id,format,creative_url,click_url,headline,body,cta,status,campaigns!inner(org_id)"
    )
    .eq("campaigns.org_id", orgId)
    .order("created_at", { ascending: false })
    .limit(12);
  return (data ?? []) as Array<{
    id: string;
    format: "image" | "video" | "html5";
    creative_url: string;
    click_url: string;
    headline: string | null;
    body: string | null;
    cta: string | null;
    status: string;
  }>;
}
