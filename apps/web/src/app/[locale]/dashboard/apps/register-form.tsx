"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { registerAppAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RegisterAppForm() {
  const tCommon = useTranslations("common");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ sdkKey: string; sdkSecret: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await registerAppAction(new FormData(e.currentTarget));
    setPending(false);
    if ("error" in res && res.error) setError(res.error);
    else if ("sdkKey" in res) setResult({ sdkKey: res.sdkKey!, sdkSecret: res.sdkSecret! });
  }

  if (result) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">App registered — save these keys</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            The SDK secret is shown once. Store it securely; you will not see it again.
          </p>
          <div>
            <p className="font-medium">SDK Key (public)</p>
            <code className="block break-all rounded-md bg-muted p-2">{result.sdkKey}</code>
          </div>
          <div>
            <p className="font-medium">SDK Secret (private)</p>
            <code className="block break-all rounded-md bg-muted p-2">{result.sdkSecret}</code>
          </div>
          <Button onClick={() => setResult(null)}>{tCommon("back")}</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Register app / site / game</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required maxLength={120} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="platform">Platform</Label>
            <select
              id="platform"
              name="platform"
              defaultValue="web"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="web">Web</option>
              <option value="ios">iOS</option>
              <option value="android">Android</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bundleOrDomain">Bundle ID / Domain</Label>
            <Input id="bundleOrDomain" name="bundleOrDomain" placeholder="com.example.app" required />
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
