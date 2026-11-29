"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { EyeIcon, GoogleIcon } from "@/components/icons";
import { fill } from "@/lib/format";
import { authCallbackUrl, getSupabase } from "@/lib/supabase/client";

export type AuthLabels = Dictionary["auth"];

/** Our own password rule; Supabase's minimum is lower. */
const MIN_PASSWORD = 8;

/** The page to return to after signing in: a path on this site in the current language, else the home page. */
function useNext(locale: string) {
  const next = useSearchParams().get("next");
  return next && (next === `/${locale}` || next.startsWith(`/${locale}/`)) && !next.startsWith("//") ? next : `/${locale}`;
}

/** Turns a Supabase auth error into a message in the visitor's language. */
function messageFor(error: { code?: string; status?: number } | null, e: AuthLabels["errors"]): string {
  switch (error?.code) {
    case "invalid_credentials":
      return e.credentials;
    case "email_not_confirmed":
      return e.notConfirmed;
    case "weak_password":
      return e.weakPassword;
    case "same_password":
      return e.samePassword;
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return e.rateLimit;
  }
  return error?.status === 429 ? e.rateLimit : e.generic;
}

/* ---------------- Shared parts ---------------- */

function Field({
  label,
  hint,
  children,
  id,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  labels,
  describedBy,
  minLength,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  labels: AuthLabels;
  describedBy?: string;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        aria-describedby={describedBy}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        dir="ltr"
        className="field-input pe-12"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? labels.hidePassword : labels.showPassword}
        aria-pressed={visible}
        className="absolute inset-e-1 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
      >
        <EyeIcon off={visible} className="size-5" />
      </button>
    </div>
  );
}

function EmailInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <input
      id={id}
      type="email"
      required
      autoComplete="email"
      inputMode="email"
      dir="ltr"
      value={value}
      onChange={(e) => onChange(e.target.value.trim())}
      className="field-input"
    />
  );
}

/** Errors are announced by screen readers as they appear. */
function Alert({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "info" }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm ${
        tone === "error" ? "border-danger/50 bg-danger/10 text-ink" : "border-line bg-brand-500/10 text-ink"
      }`}
    >
      {children}
    </p>
  );
}

function SubmitButton({ busy, children, labels }: { busy: boolean; children: ReactNode; labels: AuthLabels }) {
  return (
    <button type="submit" disabled={busy} aria-busy={busy} className="btn btn-teal w-full disabled:opacity-70">
      {busy ? labels.working : children}
    </button>
  );
}

function GoogleButton({ next, labels, onError }: { next: string; labels: AuthLabels; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  async function go() {
    const supabase = getSupabase();
    if (!supabase) return onError(labels.errors.unavailable);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: authCallbackUrl(next) } });
    // On success the browser is already on its way to Google.
    if (error) {
      setBusy(false);
      onError(messageFor(error, labels.errors));
    }
  }
  return (
    <button
      type="button"
      onClick={go}
      disabled={busy}
      aria-busy={busy}
      className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-surface px-5 font-bold text-ink transition-colors hover:border-gold-500 disabled:opacity-70"
    >
      <GoogleIcon className="size-5" />
      {busy ? labels.working : labels.google}
    </button>
  );
}

function OrDivider({ label }: { label: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-muted" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/* ---------------- Log in ---------------- */

export function LoginForm({ locale, labels }: { locale: string; labels: AuthLabels }) {
  const router = useRouter();
  const next = useNext(locale);
  const urlError = useSearchParams().get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    urlError === "link" ? labels.linkInvalid : urlError === "failed" ? labels.signInFailed : "",
  );
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState(false);
  const ids = useId();

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return setError(labels.errors.unavailable);
    setBusy(true);
    setError("");
    setUnconfirmed(false);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      setError(messageFor(error, labels.errors));
      setUnconfirmed(error.code === "email_not_confirmed");
      return;
    }
    router.replace(next);
  }

  async function resend() {
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: authCallbackUrl(next) },
    });
    if (error) setError(messageFor(error, labels.errors));
    else setResent(true);
  }

  return (
    <>
      <GoogleButton next={next} labels={labels} onError={setError} />
      <OrDivider label={labels.or} />
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <Alert>
            {error}{" "}
            {unconfirmed &&
              (resent ? (
                labels.resent
              ) : (
                <button type="button" onClick={resend} className="font-semibold text-accent underline underline-offset-2">
                  {labels.resend}
                </button>
              ))}
          </Alert>
        )}
        <Field id={`${ids}-email`} label={labels.email}>
          <EmailInput id={`${ids}-email`} value={email} onChange={setEmail} />
        </Field>
        <Field id={`${ids}-password`} label={labels.password}>
          <PasswordInput id={`${ids}-password`} value={password} onChange={setPassword} autoComplete="current-password" labels={labels} />
        </Field>
        <p className="text-end text-sm">
          <Link href={`/${locale}/forgot-password`} className="inline-flex min-h-11 items-center font-semibold text-accent underline-offset-2 hover:underline">
            {labels.forgot}
          </Link>
        </p>
        <SubmitButton busy={busy} labels={labels}>
          {labels.login}
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {labels.noAccount}{" "}
        <Link
          href={`/${locale}/signup${next !== `/${locale}` ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-accent underline underline-offset-2"
        >
          {labels.signup}
        </Link>
      </p>
    </>
  );
}

/* ---------------- Sign up ---------------- */

export function SignupForm({ locale, labels }: { locale: string; labels: AuthLabels }) {
  const router = useRouter();
  const next = useNext(locale);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const ids = useId();

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return setError(labels.errors.unavailable);
    setBusy(true);
    setError("");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: authCallbackUrl(next), data: { full_name: name.trim() } },
    });
    setBusy(false);
    if (error) return setError(messageFor(error, labels.errors));
    // Signed in straight away when email confirmation is off; otherwise a link was emailed.
    // (For an address that already has an account Supabase sends nothing, but answers the same way, so
    // this page never reveals who is registered.)
    if (data.session) router.replace(next);
    else setSentTo(email);
  }

  if (sentTo) return <CheckEmail title={labels.checkEmailTitle} text={fill(labels.checkEmailText, { email: sentTo })} locale={locale} labels={labels} />;

  return (
    <>
      <GoogleButton next={next} labels={labels} onError={setError} />
      <OrDivider label={labels.or} />
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field id={`${ids}-name`} label={labels.name}>
          <input
            id={`${ids}-name`}
            type="text"
            required
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field id={`${ids}-email`} label={labels.email}>
          <EmailInput id={`${ids}-email`} value={email} onChange={setEmail} />
        </Field>
        <Field id={`${ids}-password`} label={labels.password} hint={labels.passwordHint}>
          <PasswordInput
            id={`${ids}-password`}
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            describedBy={`${ids}-password-hint`}
            labels={labels}
          />
        </Field>
        <SubmitButton busy={busy} labels={labels}>
          {labels.signup}
        </SubmitButton>
      </form>
      <p className="mt-4 text-center text-xs text-muted">{labels.privacy}</p>
      <p className="mt-6 text-center text-sm text-muted">
        {labels.haveAccount}{" "}
        <Link
          href={`/${locale}/login${next !== `/${locale}` ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-accent underline underline-offset-2"
        >
          {labels.login}
        </Link>
      </p>
    </>
  );
}

function CheckEmail({ title, text, locale, labels }: { title: string; text: string; locale: string; labels: AuthLabels }) {
  return (
    <div role="status" className="text-center">
      <h2 className="font-heading text-2xl font-bold text-ink">{title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
      <Link href={`/${locale}/login`} className="btn btn-teal mt-6">
        {labels.backToLogin}
      </Link>
    </div>
  );
}

/* ---------------- Forgot password ---------------- */

export function ForgotForm({ locale, labels }: { locale: string; labels: AuthLabels }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const ids = useId();

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return setError(labels.errors.unavailable);
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authCallbackUrl(`/${locale}/reset-password`),
    });
    setBusy(false);
    // Supabase answers the same whether or not the address has an account, so this reveals nothing;
    // errors are real failures (rate limit, no connection).
    if (error) return setError(messageFor(error, labels.errors));
    setSentTo(email);
  }

  if (sentTo) return <CheckEmail title={labels.checkEmailTitle} text={fill(labels.resetSent, { email: sentTo })} locale={locale} labels={labels} />;

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field id={`${ids}-email`} label={labels.email}>
        <EmailInput id={`${ids}-email`} value={email} onChange={setEmail} />
      </Field>
      <SubmitButton busy={busy} labels={labels}>
        {labels.sendLink}
      </SubmitButton>
      <p className="text-center text-sm">
        <Link href={`/${locale}/login`} className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2">
          {labels.backToLogin}
        </Link>
      </p>
    </form>
  );
}

/* ---------------- Choose a new password (after the email link, or from My account) ---------------- */

export function ResetForm({ locale, labels }: { locale: string; labels: AuthLabels }) {
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "saved">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ids = useId();

  // The email link signs the visitor in (via /api/auth/callback); without a session the link didn't work.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      queueMicrotask(() => setState("invalid"));
      return;
    }
    supabase.auth.getSession().then(({ data }) => setState(data.session ? "ready" : "invalid"));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError(labels.errors.mismatch);
    const supabase = getSupabase();
    if (!supabase) return setError(labels.errors.unavailable);
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(messageFor(error, labels.errors));
    setState("saved");
  }

  if (state === "checking") return <p className="text-center text-sm text-muted" aria-busy="true">{labels.loading}</p>;
  if (state === "invalid")
    return (
      <div className="space-y-4 text-center">
        <Alert>{labels.linkInvalid}</Alert>
        <Link href={`/${locale}/forgot-password`} className="btn btn-teal">
          {labels.sendLink}
        </Link>
      </div>
    );
  if (state === "saved")
    return (
      <div className="space-y-4 text-center">
        <Alert tone="info">{labels.passwordSaved}</Alert>
        <Link href={`/${locale}/account`} className="btn btn-teal">
          {labels.account}
        </Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field id={`${ids}-new`} label={labels.newPassword} hint={labels.passwordHint}>
        <PasswordInput
          id={`${ids}-new`}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          describedBy={`${ids}-new-hint`}
          labels={labels}
        />
      </Field>
      <Field id={`${ids}-confirm`} label={labels.confirmPassword}>
        <PasswordInput id={`${ids}-confirm`} value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={MIN_PASSWORD} labels={labels} />
      </Field>
      <SubmitButton busy={busy} labels={labels}>
        {labels.savePassword}
      </SubmitButton>
    </form>
  );
}
