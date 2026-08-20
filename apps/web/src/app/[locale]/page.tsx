import { useTranslations } from "next-intl";
import { Target, ShieldCheck, Globe2, Wallet } from "lucide-react";

import { Link } from "@/i18n/navigation";

export default function HomePage() {
  const t = useTranslations("marketing");

  const features = [
    {
      icon: Target,
      title: t("featureTargetingTitle"),
      body: t("featureTargetingBody"),
    },
    {
      icon: ShieldCheck,
      title: t("featureFraudTitle"),
      body: t("featureFraudBody"),
    },
    {
      icon: Globe2,
      title: t("featureGlobalTitle"),
      body: t("featureGlobalBody"),
    },
    {
      icon: Wallet,
      title: t("featurePayoutsTitle"),
      body: t("featurePayoutsBody"),
    },
  ];

  return (
    <div>
      <section className="container flex flex-col items-center gap-6 py-20 text-center md:py-28">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
          {t("heroTitle")}
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground md:text-xl">
          {t("heroSubtitle")}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={{ pathname: "/sign-up" }}
            className="rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("ctaStart")}
          </Link>
          <Link
            href={{ pathname: "/sign-up", query: { role: "publisher" } }}
            className="rounded-md border border-border bg-background px-6 py-3 text-sm font-medium transition-colors hover:bg-secondary"
          >
            {t("ctaPublish")}
          </Link>
        </div>
      </section>

      <section className="container grid gap-6 pb-24 md:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="rounded-lg border bg-card p-6 text-card-foreground shadow-sm"
          >
            <div className="mb-4 inline-flex rounded-md bg-accent p-2 text-accent-foreground">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <h3 className="mb-2 font-semibold">{title}</h3>
            <p className="text-sm text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
