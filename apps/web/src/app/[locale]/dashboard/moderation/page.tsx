import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  approveCampaignAction,
  rejectCampaignAction,
  approveAppAction,
  rejectAppAction,
} from "./actions";
import { approvePayoutAction } from "../payouts/actions";

export default async function ModerationPage({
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

  // Pending campaigns (status pending_review) — review creatives + policy.
  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("id,name,objective,status")
    .eq("status", "pending_review")
    .order("created_at", { ascending: true })
    .limit(50);

  // Pending publisher apps.
  const { data: apps } = await supabase
    .from("publisher_apps")
    .select("id,name,platform,bundle_or_domain,status")
    .eq("status", "pending_review")
    .order("created_at", { ascending: true })
    .limit(50);

  // Payouts awaiting approval.
  const { data: payouts } = await supabase
    .from("payouts")
    .select("id,org_id,amount,currency,status,created_at")
    .eq("status", "in_review")
    .order("created_at", { ascending: true })
    .limit(50);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">{t("moderation")}</h1>

      <Section title="Campaigns awaiting review">
        {(campaigns ?? []).length === 0 ? (
          <Empty />
        ) : (
          <ul className="divide-y text-sm">
            {(campaigns ?? []).map((c) => (
              <li key={c.id} className="flex items-center justify-between py-3">
                <span>{c.name} · {c.objective}</span>
                <div className="flex gap-2">
                  <form><input type="hidden" name="id" value={c.id} /><Button formAction={approveCampaignAction} size="sm">Approve</Button></form>
                  <form><input type="hidden" name="id" value={c.id} /><Button formAction={rejectCampaignAction} size="sm" variant="destructive">Reject</Button></form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Publisher apps awaiting review">
        {(apps ?? []).length === 0 ? (
          <Empty />
        ) : (
          <ul className="divide-y text-sm">
            {(apps ?? []).map((a) => (
              <li key={a.id} className="flex items-center justify-between py-3">
                <span>{a.name} · {a.platform} · {a.bundle_or_domain}</span>
                <div className="flex gap-2">
                  <form><input type="hidden" name="id" value={a.id} /><Button formAction={approveAppAction} size="sm">Approve</Button></form>
                  <form><input type="hidden" name="id" value={a.id} /><Button formAction={rejectAppAction} size="sm" variant="destructive">Reject</Button></form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Payouts awaiting approval">
        {(payouts ?? []).length === 0 ? (
          <Empty />
        ) : (
          <ul className="divide-y text-sm">
            {(payouts ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between py-3">
                <span>${(p.amount / 100).toFixed(2)} {p.currency} · {new Date(p.created_at).toLocaleDateString()}</span>
                <ApprovePayoutForm payoutId={p.id} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground">Nothing to review.</p>;
}

function ApprovePayoutForm({ payoutId }: { payoutId: string }) {
  return (
    <form>
      <input type="hidden" name="payoutId" value={payoutId} />
      <Button formAction={approvePayoutAction} size="sm">Approve & pay</Button>
    </form>
  );
}
