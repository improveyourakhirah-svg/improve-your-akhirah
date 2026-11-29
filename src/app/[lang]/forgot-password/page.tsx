import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotForm } from "@/components/auth/auth-forms";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  // Account pages are private: keep them out of search results.
  return { title: dict.auth.forgotTitle, robots: { index: false, follow: false } };
}

export default async function Page() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={dict.auth.forgotTitle} subtitle={dict.auth.forgotSubtitle}>
      {/* The form reads the URL (?next=, ?error=), so it renders in the browser inside <Suspense>. */}
      <Suspense fallback={<FormSkeleton />}>
        <ForgotForm locale={locale} labels={dict.auth} />
      </Suspense>
    </AuthShell>
  );
}
