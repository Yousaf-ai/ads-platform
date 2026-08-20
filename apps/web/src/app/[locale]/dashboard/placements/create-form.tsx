"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createPlacementAction } from "../apps/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CreatePlacementForm({ apps }: { apps: Array<{ id: string; name: string }> }) {
  const tCommon = useTranslations("common");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await createPlacementAction(new FormData(e.currentTarget));
    setPending(false);
    if ("error" in res && res.error) setError(res.error);
    else e.currentTarget.reset();
  }

  if (apps.length === 0) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          Register an app first, then create placements for it.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Create placement</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="appId">App</Label>
            <select
              id="appId"
              name="appId"
              required
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Placement name</Label>
            <Input id="name" name="name" required maxLength={120} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <select
              id="type"
              name="type"
              defaultValue="banner"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="banner">Banner</option>
              <option value="interstitial">Interstitial</option>
              <option value="rewarded">Rewarded</option>
              <option value="native">Native</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="floorCpm">Floor CPM</Label>
            <Input id="floorCpm" name="floorCpm" type="number" step="0.01" defaultValue="0.5" required />
          </div>
          {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending ? tCommon("loading") : tCommon("create")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
