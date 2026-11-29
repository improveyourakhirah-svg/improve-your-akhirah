import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/auth/auth-forms";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  // Account pages are private: keep them out of search results.
  return { title: dict.auth.resetTitle, robots: { index: false, follow: false } };
}

export default async function Page() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={dict.auth.resetTitle}>
      {/* Signed-in state is only known in the browser. */}
      <Suspense fallback={<FormSkeleton />}>
        <ResetForm locale={locale} labels={dict.auth} />
      </Suspense>
    </AuthShell>
  );
}
