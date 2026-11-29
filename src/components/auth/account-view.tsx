"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookCheckIcon } from "@/components/icons";
import { MyLibrary, type LibraryLabels } from "@/components/library/library-panels";
import { fill } from "@/lib/format";
import type { PlaceNames } from "@/lib/library";
import { getSupabase } from "@/lib/supabase/client";
import type { AuthLabels } from "./auth-forms";

/** The signed-in visitor's name, from sign-up or from Google. */
export function displayName(user: User): string {
  const meta = user.user_metadata as { full_name?: string; name?: string };
  return (meta.full_name || meta.name || "").trim();
}

/** The "My account" page body. Visitors who aren't signed in are sent to log in first. */
export function AccountView({
  locale,
  labels,
  names,
  library,
}: {
  locale: string;
  labels: AuthLabels;
  names: PlaceNames;
  library: LibraryLabels;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    const toLogin = () => router.replace(`/${locale}/login?next=${encodeURIComponent(`/${locale}/account`)}`);
    if (!supabase) return toLogin();
    // getUser() asks Supabase, so a revoked or expired session can't show a stale account.
    supabase.auth.getUser().then(({ data }) => (data.user ? setUser(data.user) : toLogin()));
  }, [locale, router]);

  async function logout() {
    setBusy(true);
    await getSupabase()?.auth.signOut();
    router.replace(`/${locale}`);
  }

  if (!user) return <p className="text-center text-sm text-muted" aria-busy="true">{labels.loading}</p>;

  const name = displayName(user);
  const providers = (user.app_metadata.providers as string[] | undefined) ?? [user.app_metadata.provider ?? "email"];
  const methods = providers.map((p) => (p === "google" ? labels.methodGoogle : labels.methodEmail)).join(" · ");
  const since = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(user.created_at));

  return (
    <div className="space-y-6">
      <section className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-800 font-heading text-3xl font-bold text-gold-300 shadow-[0_0_0_2px_var(--color-gold-400)]"
        >
          {(name || user.email || "?").charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          {name && <p className="truncate text-xl font-bold text-ink">{name}</p>}
          <p className="truncate text-sm text-muted" dir="ltr">
            {user.email}
          </p>
        </div>
      </section>

      <dl className="divide-y divide-line rounded-2xl border border-line text-sm">
        <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
          <dt className="text-muted">{labels.signInMethod}</dt>
          <dd className="font-semibold text-ink">{methods}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
          <dt className="sr-only">{labels.memberSince}</dt>
          <dd className="text-muted">{fill(labels.memberSince, { date: since })}</dd>
        </div>
      </dl>

      <MyLibrary locale={locale} names={names} labels={library} />

      <section className="rounded-2xl bg-brand-500/10 p-4">
        <h2 className="flex items-center gap-2 font-bold text-ink">
          <BookCheckIcon className="size-5 text-accent" />
          {labels.comingTitle}
        </h2>
        <p className="mt-1 text-sm text-muted">{labels.comingText}</p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        {providers.includes("email") && (
          <Link href={`/${locale}/reset-password`} className="btn btn-teal flex-1">
            {labels.changePassword}
          </Link>
        )}
        <button type="button" onClick={logout} disabled={busy} aria-busy={busy} className="chip min-h-12 flex-1 justify-center">
          {busy ? labels.working : labels.logout}
        </button>
      </div>
    </div>
  );
}
