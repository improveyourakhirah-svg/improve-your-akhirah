import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "@/components/auth/account-view";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { placeNames } from "@/lib/place-names";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  // Account pages are private: keep them out of search results.
  return { title: dict.auth.accountTitle, robots: { index: false, follow: false } };
}

export default async function Page() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={dict.auth.accountTitle}>
      {/* Signed-in state is only known in the browser. */}
      <Suspense fallback={<FormSkeleton />}>
        <AccountView
          locale={locale}
          labels={dict.auth}
          names={placeNames(locale)}
          library={dict.library}
          notes={dict.notes}
          khatam={dict.khatam}
        />
      </Suspense>
    </AuthShell>
  );
}
