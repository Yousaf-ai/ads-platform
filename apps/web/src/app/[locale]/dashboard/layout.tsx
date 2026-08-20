import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/session";
import { DashboardSidebar } from "@/components/dashboard/sidebar";

// Dashboard routes depend on the signed-in user's session — render per
// request, never statically generate.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await requireUser(locale);
  if (!profile) redirect(`/${locale}/sign-in`);

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <DashboardSidebar profile={profile} />
      <div className="flex-1 overflow-x-hidden">
        <div className="container py-8">{children}</div>
      </div>
    </div>
  );
}
