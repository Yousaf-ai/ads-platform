"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { fundWalletAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function FundWalletForm({ balance }: { balance: number }) {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await fundWalletAction(new FormData(e.currentTarget));
    setPending(false);
    if ("error" in res && res.error) setError(res.error);
    else if ("url" in res && res.url) window.location.href = res.url;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Add funds</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">
          Current balance: <span className="font-medium text-foreground">${(balance / 100).toFixed(2)}</span>
        </p>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2 sm:col-span-1">
            <Label htmlFor="amount">Amount (USD, whole dollars)</Label>
            <Input id="amount" name="amount" type="number" min="1" max="1000000" step="1" defaultValue="100" required />
          </div>
          <div className="space-y-2 sm:col-span-1">
            <Label htmlFor="currency">Currency</Label>
            <select
              id="currency"
              name="currency"
              defaultValue="USD"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
              <option value="CAD">CAD</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? tCommon("loading") : "Add funds"}
            </Button>
          </div>
        </form>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
