import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  // Account pages are private: keep them out of search results.
  return { title: dict.auth.loginTitle, robots: { index: false, follow: false } };
}

export default async function Page() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={dict.auth.loginTitle} subtitle={dict.auth.loginSubtitle}>
      {/* The form reads the URL (?next=, ?error=), so it renders in the browser inside <Suspense>. */}
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm locale={locale} labels={dict.auth} />
      </Suspense>
    </AuthShell>
  );
}
