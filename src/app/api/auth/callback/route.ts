import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale } from "@/i18n/config";
import { createServerSupabase } from "@/lib/supabase/server";

/** A same-site path to go to afterwards, never another site ("//evil.com", "/\evil.com"). */
function safeNext(value: string | null): string | null {
  return value && /^\/[^/\\]/.test(value) ? value : null;
}

/**
 * Where Google sign-in and the links in account emails (confirm address, reset password) land.
 * Supabase adds a one-time `code`; swapping it for a session sets the login cookies, then we go to `next`.
 * The swap needs a secret the browser stored when the flow started, so the link must open on the same device.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const lang = next?.split("/")[1] ?? "";
  const locale = isLocale(lang) ? lang : defaultLocale;

  const code = searchParams.get("code");
  if (code) {
    try {
      const supabase = await createServerSupabase();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next ?? `/${locale}/account`, origin));
    } catch {
      // Falls through to the error page below.
    }
  }

  // "link": an expired or used email link, or one opened on another device. "failed": e.g. Google sign-in cancelled.
  const providerError = searchParams.get("error") && searchParams.get("error_code") !== "otp_expired";
  const reason = providerError ? "failed" : "link";
  return NextResponse.redirect(new URL(`/${locale}/login?error=${reason}`, origin));
}
