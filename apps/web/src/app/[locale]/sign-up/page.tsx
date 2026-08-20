import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { SignUpForm } from "@/components/auth/sign-up-form";

export default async function SignUpPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="container flex items-center justify-center py-16 md:py-24">
      {/* useSearchParams requires a Suspense boundary during static prerender. */}
      <Suspense fallback={null}>
        <SignUpForm />
      </Suspense>
    </div>
  );
}
