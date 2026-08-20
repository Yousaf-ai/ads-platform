"use client";

import { useLocale } from "next-intl";
import { Globe } from "lucide-react";

import { Link, usePathname } from "@/i18n/navigation";
import { locales, localeNames, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

export function LocaleSwitcher() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1 text-sm">
      <Globe className="h-4 w-4 text-muted-foreground" aria-hidden />
      <ul className="flex items-center gap-1">
        {locales.map((l) => {
          const active = l === locale;
          return (
            <li key={l}>
              <Link
                href={{ pathname }}
                locale={l}
                scroll={false}
                className={cn(
                  "rounded-md px-2 py-1 transition-colors",
                  active
                    ? "bg-secondary text-secondary-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
                aria-current={active ? "true" : undefined}
              >
                {localeNames[l]}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
