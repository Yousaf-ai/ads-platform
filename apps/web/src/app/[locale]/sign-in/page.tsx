import { setRequestLocale } from "next-intl/server";
import { SignInForm } from "@/components/auth/sign-in-form";

export default async function SignInPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="container flex items-center justify-center py-16 md:py-24">
      <SignInForm />
    </div>
  );
}
