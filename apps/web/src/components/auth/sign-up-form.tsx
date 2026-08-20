"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { getBrowserClient } from "@/lib/supabase/client";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
  role: z.enum(["advertiser", "publisher"]),
});

type Role = "advertiser" | "publisher";

export function SignUpForm() {
  const t = useTranslations("auth");
  const tErr = useTranslations("errors");
  const router = useRouter();
  const search = useSearchParams();
  const initialRole: Role = search.get("role") === "publisher" ? "publisher" : "advertiser";

  const [role, setRole] = useState<Role>(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      email: String(form.get("email")),
      password: String(form.get("password")),
      fullName: String(form.get("fullName")),
      role,
    });
    if (!parsed.success) {
      setError(tErr("generic"));
      return;
    }
    setPending(true);
    const supabase = getBrowserClient();
    const { error: err } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName, role: parsed.data.role },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setPending(false);
    if (err) {
      setError(err.message);
      return;
    }
    setDone(true);
  }

  async function onGoogle() {
    const supabase = getBrowserClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  if (done) {
    return (
      <div className="mx-auto w-full max-w-sm space-y-4 text-center">
        <h1 className="text-2xl font-semibold">{t("signUpTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("email")} ✓ — {t("verify")}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold">{t("signUpTitle")}</h1>
      </div>

      <Button type="button" variant="outline" className="w-full" onClick={onGoogle} disabled={pending}>
        {t("continueWithGoogle")}
      </Button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">{t("or")}</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t("role")}</Label>
        <div className="grid grid-cols-2 gap-2">
          {(["advertiser", "publisher"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={cn(
                "rounded-md border px-3 py-2 text-sm transition-colors",
                role === r
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-input bg-background hover:bg-secondary"
              )}
            >
              {r === "advertiser" ? t("roleAdvertiser") : t("rolePublisher")}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName">{t("fullName")}</Label>
          <Input id="fullName" name="fullName" autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t("password")}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>
          {t("signUpSubmit")}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {t("alreadyHaveAccount")}{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          {t("signInSubmit")}
        </Link>
      </p>
    </div>
  );
}
