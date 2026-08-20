"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createCampaignAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CreateCampaignForm() {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const result = await createCampaignAction(new FormData(e.currentTarget));
    setPending(false);
    if ("error" in result && result.error) {
      setError(result.error);
      return;
    }
    router.push("/dashboard/campaigns");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("campaigns")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="name">Campaign name</Label>
            <Input id="name" name="name" required maxLength={120} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="objective">Objective</Label>
            <select
              id="objective"
              name="objective"
              defaultValue="website_traffic"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="app_installs">App installs</option>
              <option value="website_traffic">Website traffic</option>
              <option value="conversions">Conversions</option>
              <option value="video_views">Video views</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bidStrategy">Bid strategy</Label>
            <select
              id="bidStrategy"
              name="bidStrategy"
              defaultValue="cpc"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="cpc">CPC</option>
              <option value="cpm">CPM</option>
              <option value="ocpm">oCPM</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetCpc">Target CPC</Label>
            <Input id="targetCpc" name="targetCpc" type="number" step="0.01" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dailyBudget">Daily budget</Label>
            <Input id="dailyBudget" name="dailyBudget" type="number" step="0.01" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="geo">Geo (comma-separated, ISO-2)</Label>
            <Input id="geo" name="geo" placeholder="US,GB,CA" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="os">OS (comma-separated)</Label>
            <Input id="os" name="os" placeholder="ios,android" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="device">Device</Label>
            <Input id="device" name="device" placeholder="mobile,desktop" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="language">Language (ISO-2)</Label>
            <Input id="language" name="language" placeholder="en,es" />
          </div>

          <input type="hidden" name="currency" value="USD" />

          {error && <p className="text-sm text-destructive md:col-span-2">{error}</p>}
          <div className="md:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending ? tCommon("loading") : tCommon("create")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
