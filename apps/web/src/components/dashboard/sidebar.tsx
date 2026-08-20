"use client";

import { useTranslations } from "next-intl";
import {
  LayoutDashboard,
  Megaphone,
  Image,
  CreditCard,
  Smartphone,
  LayoutGrid,
  Wallet,
  BarChart3,
  ShieldAlert,
  Settings,
  LogOut,
} from "lucide-react";

import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Profile, UserRole } from "@ads/shared";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "overview", icon: LayoutDashboard, roles: ["advertiser", "publisher", "admin"] },
  { href: "/dashboard/campaigns", label: "campaigns", icon: Megaphone, roles: ["advertiser", "admin"] },
  { href: "/dashboard/creatives", label: "creatives", icon: Image, roles: ["advertiser", "admin"] },
  { href: "/dashboard/billing", label: "billing", icon: CreditCard, roles: ["advertiser", "admin"] },
  { href: "/dashboard/apps", label: "apps", icon: Smartphone, roles: ["publisher", "admin"] },
  { href: "/dashboard/placements", label: "placements", icon: LayoutGrid, roles: ["publisher", "admin"] },
  { href: "/dashboard/payouts", label: "payouts", icon: Wallet, roles: ["publisher", "admin"] },
  { href: "/dashboard/analytics", label: "analytics", icon: BarChart3, roles: ["advertiser", "publisher", "admin"] },
  { href: "/dashboard/moderation", label: "moderation", icon: ShieldAlert, roles: ["admin"] },
  { href: "/dashboard/fraud", label: "fraud", icon: ShieldAlert, roles: ["admin"] },
  { href: "/dashboard/settings", label: "settings", icon: Settings, roles: ["advertiser", "publisher", "admin"] },
];

export function DashboardSidebar({ profile }: { profile: Profile }) {
  const t = useTranslations("dashboard");
  const tNav = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();

  const items = NAV.filter((n) => n.roles.includes(profile.role));

  async function signOut() {
    const supabase = getBrowserClient();
    await supabase.auth.signOut();
    router.replace("/sign-in");
  }

  return (
    <aside className="hidden w-60 shrink-0 border-r bg-card md:block">
      <div className="flex h-full flex-col">
        <div className="p-4">
          <p className="text-sm text-muted-foreground">{t("welcome", { name: profile.full_name ?? profile.email })}</p>
          <p className="mt-1 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs font-medium uppercase text-secondary-foreground">
            {profile.role}
          </p>
        </div>
        <nav className="flex-1 space-y-1 px-2">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {t(item.label as never)}
              </Link>
            );
          })}
        </nav>
        <div className="p-2">
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {tNav("signOut")}
          </button>
        </div>
      </div>
    </aside>
  );
}
