"use client";

import { useTranslations } from "next-intl";
import { Megaphone } from "lucide-react";

import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { cn } from "@/lib/utils/cn";
import { useQueryState } from "@/lib/auth/use-session";

export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { profile, loading } = useQueryState();

  const links: { href: string; label: string }[] = [
    { href: "/advertiser", label: t("advertiser") },
    { href: "/publisher", label: t("publisher") },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Megaphone className="h-5 w-5 text-primary" aria-hidden />
          <span>Ads Platform</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground",
                pathname.startsWith(l.href) && "text-foreground"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block">
            <LocaleSwitcher />
          </div>
          {loading ? null : profile ? (
            <Link
              href="/dashboard"
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t("dashboard")}
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/sign-in"
                className="rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                {t("signIn")}
              </Link>
              <Link
                href="/sign-up"
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {t("signUp")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
