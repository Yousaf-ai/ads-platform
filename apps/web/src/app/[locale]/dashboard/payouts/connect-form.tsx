"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { startConnectOnboardingAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ConnectOnboarding({
  status,
}: {
  status: { connected: boolean; payoutsEnabled: boolean; detailsSubmitted: boolean };
}) {
  const tCommon = useTranslations("common");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setError(null);
    setPending(true);
    const res = await startConnectOnboardingAction();
    setPending(false);
    if ("error" in res && res.error) setError(res.error);
    else if ("url" in res && res.url) window.location.href = res.url;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Payout account (Stripe Connect)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {status.connected ? (
          <ul className="space-y-1 text-muted-foreground">
            <li>Connect account: connected</li>
            <li>Details submitted: {status.detailsSubmitted ? "yes" : "no"}</li>
            <li>Payouts enabled: {status.payoutsEnabled ? "yes" : "no — finish onboarding"}</li>
          </ul>
        ) : (
          <p className="text-muted-foreground">
            Complete Stripe Connect onboarding (KYC) to receive payouts. Net-30 terms, $50 minimum.
          </p>
        )}
        {error && <p className="text-destructive">{error}</p>}
        <Button onClick={start} disabled={pending}>
          {pending ? tCommon("loading") : status.connected ? "Resume onboarding" : "Start onboarding"}
        </Button>
      </CardContent>
    </Card>
  );
}
