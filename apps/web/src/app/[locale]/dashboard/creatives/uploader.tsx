"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { uploadCreativeAction, listCampaignsForUserAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreativePreview } from "@/components/ads/creative-preview";

export function CreativeUploader() {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const [campaigns, setCampaigns] = useState<Array<{ id: string; name: string }>>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    format: "image" | "video";
    url: string;
  } | null>(null);

  useEffect(() => {
    listCampaignsForUserAction().then(setCampaigns).catch(() => {});
  }, []);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview({ format: file.type.startsWith("video") ? "video" : "image", url });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await uploadCreativeAction(new FormData(e.currentTarget));
    setPending(false);
    if ("error" in res && res.error) setError(res.error);
    else e.currentTarget.reset();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Upload creative</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="campaignId">Campaign</Label>
            <select
              id="campaignId"
              name="campaignId"
              required
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="format">Format</Label>
              <select
                id="format"
                name="format"
                defaultValue="image"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="file">File (max 5MB)</Label>
              <Input id="file" name="file" type="file" required onChange={onFile} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="clickUrl">Click URL</Label>
            <Input id="clickUrl" name="clickUrl" type="url" placeholder="https://" required />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="headline">Headline</Label>
              <Input id="headline" name="headline" maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="body">Body</Label>
              <Input id="body" name="body" maxLength={300} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cta">CTA</Label>
              <Input id="cta" name="cta" maxLength={40} defaultValue="Learn more" />
            </div>
          </div>

          {preview && (
            <CreativePreview
              format={preview.format}
              creativeUrl={preview.url}
              clickUrl="#"
              headline="Preview"
              body="Live preview"
              cta="Learn more"
            />
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? tCommon("loading") : tCommon("create")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
