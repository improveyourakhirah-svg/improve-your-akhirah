"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { UserIcon } from "@/components/icons";
import { authEnabled, getSupabase } from "@/lib/supabase/client";
import { displayName } from "./account-view";

/** Pages where a "log in" link shouldn't send people back to after signing in. */
const AUTH_PATHS = ["login", "signup", "forgot-password", "reset-password", "account"];

/**
 * The header's account button: "Log in" when signed out, the visitor's initial when signed in.
 * Sign-in state lives in the browser, so every page stays prerendered for everyone.
 */
export function AccountButton({ locale, labels }: { locale: string; labels: { login: string; account: string } }) {
  const router = useRouter();
  // undefined: still checking (draws an empty space the same size, so the header doesn't jump).
  const [user, setUser] = useState<User | null | undefined>(authEnabled ? undefined : null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    // Fires straight away with the current session, then on every sign-in and sign-out (in any tab).
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!authEnabled) return null;
  if (user === undefined) return <span aria-hidden="true" className="inline-block size-11" />;

  if (!user) {
    const href = `/${locale}/login`;
    // Come back to this page after logging in (read at click time: the header outlives page changes).
    const goToLogin = (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      const here = window.location.pathname;
      const onAuthPage = AUTH_PATHS.some((p) => here === `/${locale}/${p}`);
      if (onAuthPage || here === `/${locale}`) return;
      e.preventDefault();
      router.push(`${href}?next=${encodeURIComponent(here)}`);
    };
    return (
      <Link href={href} onClick={goToLogin} className="icon-btn" aria-label={labels.login} title={labels.login}>
        <UserIcon className="size-5" />
      </Link>
    );
  }

  const initial = (displayName(user) || user.email || "?").charAt(0).toUpperCase();
  return (
    <Link href={`/${locale}/account`} className="icon-btn" aria-label={labels.account} title={labels.account}>
      <span className="flex size-8 items-center justify-center rounded-full bg-gold-300 text-sm font-bold text-brand-900">{initial}</span>
    </Link>
  );
}
