import { useTranslations } from "next-intl";
import { Target, BarChart3, MousePointerClick, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default function AdvertiserPage() {
  const t = useTranslations("marketing");
  const nav = useTranslations("nav");

  const points = [
    { icon: Target, title: t("featureTargetingTitle"), body: t("featureTargetingBody") },
    { icon: MousePointerClick, title: t("ctaStart"), body: t("heroSubtitle") },
    { icon: BarChart3, title: t("featureGlobalTitle"), body: t("featureGlobalBody") },
    { icon: ShieldCheck, title: t("featureFraudTitle"), body: t("featureFraudBody") },
  ];

  return (
    <section className="container py-16 md:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
          {t("heroTitle")}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{t("heroSubtitle")}</p>
        <Link
          href="/sign-up"
          className="mt-8 inline-block rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {nav("signUp")}
        </Link>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-2">
        {points.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-lg border bg-card p-6 shadow-sm">
            <Icon className="mb-3 h-6 w-6 text-primary" aria-hidden />
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
