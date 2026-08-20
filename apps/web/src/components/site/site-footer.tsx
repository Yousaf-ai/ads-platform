import { useTranslations } from "next-intl";

export function SiteFooter() {
  const t = useTranslations("nav");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-secondary/30">
      <div className="container flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <p>© {year} Ads Platform. {t("dashboard")}.</p>
        <p className="text-xs">
          Stripe · Supabase · Vercel — secure by design, global by default.
        </p>
      </div>
    </footer>
  );
}
