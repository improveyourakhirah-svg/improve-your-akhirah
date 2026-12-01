"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowIcon, BookCheckIcon, BookIcon, CheckIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fill } from "@/lib/format";
import { completeKhatam, JUZ_COUNT, listKhatams, setJuzRead, startKhatam, type Khatam } from "@/lib/khatam";
import { LibraryError } from "@/lib/library";
import { authEnabled, getSupabase } from "@/lib/supabase/client";

export type KhatamLabels = Dictionary["khatam"];
/** Where each juz begins, and its traditional Arabic name (from src/data/quran/juz.json). */
export type JuzStart = { number: number; surah: number; ayah: number; nameArabic: string };

type State =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "error" }
  | { status: "ready"; current: Khatam | null; finished: Khatam[] };

/** Signed-in state plus the user's Khatams, loaded once sign-in is known. */
function useKhatams() {
  // undefined: not known yet. Without Supabase keys nobody can sign in, so it is known straight away.
  const [user, setUser] = useState<User | null | undefined>(authEnabled ? undefined : null);
  /** What was loaded, and for which account (so another account's data never shows). */
  const [loaded, setLoaded] = useState<{ userId: string; state: State } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // `user` itself changes on every token refresh; only a different account needs a reload.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let stale = false;
    listKhatams()
      .then((k) => !stale && setLoaded({ userId, state: { status: "ready", ...k } }))
      .catch(() => !stale && setLoaded({ userId, state: { status: "error" } }));
    return () => {
      stale = true;
    };
  }, [userId, attempt]);

  const state: State =
    user === undefined
      ? { status: "loading" }
      : user === null
        ? { status: "signed-out" }
        : loaded?.userId === user.id
          ? loaded.state
          : { status: "loading" };

  const setState = useCallback(
    (next: State | ((s: State) => State)) =>
      setLoaded((l) => l && { ...l, state: typeof next === "function" ? next(l.state) : next }),
    [],
  );
  const retry = () => {
    setLoaded(null);
    setAttempt((a) => a + 1);
  };
  return { state, setState, retry };
}

function useFormats(locale: string) {
  return useMemo(() => {
    const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
    const nf = new Intl.NumberFormat(locale);
    const pct = new Intl.NumberFormat(locale, { style: "percent" });
    return {
      date: (iso: string) => date.format(new Date(iso)),
      n: (x: number) => nf.format(x),
      pct: (x: number) => pct.format(x),
    };
  }, [locale]);
}

/** Whole days from start to finish, at least 1. */
function daysBetween(from: string, to: string) {
  return Math.max(1, Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000));
}

/** The Khatam tracker page body. */
export function KhatamTracker({
  locale,
  juzList,
  surahNames,
  labels,
  juzLabel,
  juzStartsAt,
}: {
  locale: string;
  juzList: JuzStart[];
  /** Surah names in the page language, by number − 1. */
  surahNames: string[];
  labels: KhatamLabels;
  /** "Juz {n}" */
  juzLabel: string;
  /** "Begins at {surah} {ref}" */
  juzStartsAt: string;
}) {
  const { state, setState, retry } = useKhatams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const f = useFormats(locale);
  // The latest state, for checking after a save whether that was the 30th juz (taps can overlap).
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="glass mx-auto max-w-3xl space-y-4 rounded-3xl p-6">
        <span className="sr-only">{labels.loading}</span>
        <span className="mx-auto block size-40 animate-pulse rounded-full bg-line" />
        <span className="block h-40 animate-pulse rounded-2xl bg-line" />
      </div>
    );
  }

  if (state.status === "signed-out") {
    const back = `/${locale}/tools/khatam`;
    return (
      <section className="glass mx-auto max-w-xl rounded-3xl p-6 text-center sm:p-8">
        <span className="glass-icon mx-auto size-16">
          <BookCheckIcon className="size-8" />
        </span>
        <h2 className="font-heading mt-5 text-2xl font-bold text-ink">{labels.signedOutTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{labels.signedOutText}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={`/${locale}/login?next=${encodeURIComponent(back)}`} className="btn btn-teal">
            {labels.login}
          </Link>
          <Link href={`/${locale}/signup?next=${encodeURIComponent(back)}`} className="chip min-h-12 justify-center">
            {labels.signup}
          </Link>
        </div>
      </section>
    );
  }

  if (state.status === "error") {
    return (
      <section className="glass mx-auto max-w-xl rounded-3xl p-6 text-center">
        <p role="alert" className="text-sm text-ink">
          {labels.loadError}
        </p>
        <button type="button" onClick={retry} className="btn btn-teal mt-4">
          {labels.retry}
        </button>
      </section>
    );
  }

  const { current, finished } = state;

  async function start() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      // A Khatam whose 30th juz was ticked but whose finish didn't save yet is finished first.
      let done = finished;
      if (current && !current.completed_at && current.juz.length === JUZ_COUNT) {
        const completed_at = await completeKhatam(current.id);
        done = [{ ...current, completed_at, juz: [] }, ...finished];
      } else if (current?.completed_at) {
        done = [{ ...current, juz: [] }, ...finished];
      }
      const fresh = await startKhatam();
      setState({ status: "ready", current: fresh, finished: done });
    } catch (err) {
      // Most likely another device started one at the same moment: show what is saved.
      setError(err instanceof LibraryError && err.reason === "limit" ? labels.limit : labels.error);
      listKhatams()
        .then((k) => setState({ status: "ready", ...k }))
        .catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  if (!current) {
    const last = finished[0];
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="glass rounded-3xl p-6 text-center sm:p-8">
          <span className="glass-icon mx-auto size-16">
            <BookIcon className="size-8" />
          </span>
          <h2 className="font-heading mt-5 text-2xl font-bold text-ink">{finished.length ? labels.startAgainTitle : labels.startTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {last ? fill(labels.lastFinished, { date: f.date(last.completed_at!) }) : labels.startText}
          </p>
          <button type="button" onClick={start} disabled={busy} aria-busy={busy} className="btn btn-teal mt-6">
            {busy ? labels.starting : labels.start}
          </button>
          {error && (
            <p role="alert" className="mt-3 text-sm font-semibold text-danger">
              {error}
            </p>
          )}
        </section>
        <History finished={finished} labels={labels} f={f} />
      </div>
    );
  }

  const khatam = current;
  const read = new Set(khatam.juz.map((j) => j.juz));
  const count = read.size;
  const locked = Boolean(khatam.completed_at);
  const nextJuz = juzList.find((j) => !read.has(j.number));

  async function toggle(juz: number) {
    if (locked) return;
    const on = !read.has(juz);
    setError("");
    const apply = (k: Khatam, add: boolean): Khatam => ({
      ...k,
      juz: add ? [...k.juz.filter((j) => j.juz !== juz), { juz, read_at: new Date().toISOString() }] : k.juz.filter((j) => j.juz !== juz),
    });
    // Update straight away, undo if the save fails.
    setState((s) => (s.status === "ready" && s.current ? { ...s, current: apply(s.current, on) } : s));
    try {
      await setJuzRead(khatam.id, juz, on);
    } catch {
      setState((s) => (s.status === "ready" && s.current ? { ...s, current: apply(s.current, !on) } : s));
      setError(labels.error);
      return;
    }
    // The last juz: record the Khatam as finished. If that fails (or another tick is still saving),
    // the other tick's check or "Start a new Khatam" finishes it.
    const now = latest.current;
    if (on && now.status === "ready" && now.current?.id === khatam.id && !now.current.completed_at && now.current.juz.length === JUZ_COUNT) {
      completeKhatam(khatam.id)
        .then((completed_at) =>
          setState((s) => (s.status === "ready" && s.current?.id === khatam.id ? { ...s, current: { ...s.current, completed_at } } : s)),
        )
        .catch(() => {});
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {count === JUZ_COUNT ? (
        <section aria-labelledby="khatam-done" className="khatam-done rounded-3xl p-6 text-center sm:p-8">
          <span aria-hidden="true" className="font-quran block text-4xl text-gold-300">
            الحمد لله
          </span>
          <h2 id="khatam-done" className="font-heading mt-3 text-3xl font-bold text-cream-100">
            {labels.completeTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-cream-100/85">{labels.completeText}</p>
          <p className="mt-2 text-sm text-cream-100/85">
            {fill(labels.completeDates, {
              start: f.date(khatam.started_at),
              end: f.date(khatam.completed_at ?? new Date().toISOString()),
            })}
          </p>
          <button type="button" onClick={start} disabled={busy} aria-busy={busy} className="btn btn-gold mt-6">
            {busy ? labels.starting : labels.startAnother}
          </button>
        </section>
      ) : (
        <section aria-labelledby="khatam-progress" className="glass rounded-3xl p-5 sm:p-7">
          <h2 id="khatam-progress" className="sr-only">
            {labels.progressTitle}
          </h2>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ProgressRing value={count / JUZ_COUNT} label={f.pct(count / JUZ_COUNT)} />
            <div className="w-full min-w-0 flex-1 text-center sm:text-start">
              <p className="font-heading text-2xl font-bold text-ink">
                {fill(labels.progress, { n: f.n(count), total: f.n(JUZ_COUNT) })}
              </p>
              <p className="mt-1 text-sm text-muted">
                {fill(labels.remaining, { n: f.n(JUZ_COUNT - count) })} · {fill(labels.startedOn, { date: f.date(khatam.started_at) })}
              </p>
              {nextJuz && (
                <Link
                  href={`/${locale}/quran/${nextJuz.surah}#v-${nextJuz.ayah}`}
                  className="card-premium mt-4 flex items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start"
                >
                  <span className="star-badge shrink-0" aria-hidden="true">
                    <span>{f.n(nextJuz.number)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted">{labels.next}</span>
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-bold text-ink">{fill(juzLabel, { n: f.n(nextJuz.number) })}</span>
                      <span lang="ar" dir="rtl" className="font-quran text-lg text-accent">
                        {nextJuz.nameArabic}
                      </span>
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {fill(juzStartsAt, {
                        surah: surahNames[nextJuz.surah - 1] ?? String(nextJuz.surah),
                        ref: `${f.n(nextJuz.surah)}:${f.n(nextJuz.ayah)}`,
                      })}
                    </span>
                  </span>
                  <ArrowIcon className="size-5 shrink-0 text-gold-600 rtl:-scale-x-100 dark:text-gold-300" />
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="khatam-grid" className="glass rounded-3xl p-4 sm:p-6">
        <h2 id="khatam-grid" className="font-heading text-xl font-bold text-ink">
          {labels.gridTitle}
        </h2>
        <p className="mt-1 text-sm text-muted">{locked ? labels.gridLocked : labels.gridHint}</p>
        {error && (
          <p role="alert" className="mt-2 text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <ul className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10">
          {juzList.map((j) => {
            const on = read.has(j.number);
            return (
              <li key={j.number}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={locked}
                  onClick={() => toggle(j.number)}
                  aria-label={fill(juzLabel, { n: f.n(j.number) })}
                  title={`${fill(juzLabel, { n: f.n(j.number) })} · ${j.nameArabic}`}
                  className="juz-tile"
                >
                  <span className="text-lg font-bold tabular-nums">{f.n(j.number)}</span>
                  <CheckIcon className="juz-tile-check size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <History finished={finished} labels={labels} f={f} />
    </div>
  );
}

/** A circle that fills clockwise (anticlockwise in RTL) as juz are read. */
function ProgressRing({ value, label }: { value: number; label: string }) {
  return (
    <div className="relative size-40 shrink-0">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90 rtl:-scale-y-100" aria-hidden="true">
        <circle cx="80" cy="80" r="68" fill="none" strokeWidth="12" className="stroke-line" />
        <circle
          cx="80"
          cy="80"
          r="68"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - value * 100}
          className="stroke-gold-500 transition-[stroke-dashoffset] duration-700 ease-out-expo"
          style={{ opacity: value > 0 ? 1 : 0 }}
        />
      </svg>
      <span className="font-heading absolute inset-0 flex items-center justify-center text-4xl font-bold text-ink tabular-nums">{label}</span>
    </div>
  );
}

function History({ finished, labels, f }: { finished: Khatam[]; labels: KhatamLabels; f: ReturnType<typeof useFormats> }) {
  if (!finished.length) return null;
  return (
    <section aria-labelledby="khatam-history" className="glass rounded-3xl p-4 sm:p-6">
      <h2 id="khatam-history" className="font-heading text-xl font-bold text-ink">
        {fill(labels.historyTitle, { n: f.n(finished.length) })}
      </h2>
      <ol className="mt-3 divide-y divide-line">
        {finished.map((k, i) => {
          const days = daysBetween(k.started_at, k.completed_at!);
          return (
            <li key={k.id} className="flex items-center gap-3 py-3">
              <span className="star-badge shrink-0" aria-hidden="true">
                <span>{f.n(finished.length - i)}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">
                  {fill(labels.historyItem, { start: f.date(k.started_at), end: f.date(k.completed_at!) })}
                </span>
                <span className="block text-xs text-muted">{fill(days === 1 ? labels.durationOne : labels.duration, { n: f.n(days) })}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** A small Khatam card for the My account page: progress so far, linking to the tracker. */
export function KhatamSummary({ locale, labels }: { locale: string; labels: KhatamLabels }) {
  const { state } = useKhatams();
  const f = useFormats(locale);
  if (state.status !== "ready") return null;
  const count = state.current?.juz.length ?? 0;
  const href = `/${locale}/tools/khatam`;
  return (
    <section aria-labelledby="acc-khatam">
      <h2 id="acc-khatam" className="font-bold text-ink">
        {labels.title}
      </h2>
      <Link
        href={href}
        className="mt-2 flex min-h-14 items-center gap-3 rounded-2xl border border-line px-4 py-3 transition-colors hover:border-gold-500"
      >
        <BookCheckIcon className="size-5 shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          {state.current ? (
            <>
              <span className="block font-semibold text-ink">{fill(labels.progress, { n: f.n(count), total: f.n(JUZ_COUNT) })}</span>
              <span
                className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={JUZ_COUNT}
                aria-valuenow={count}
                aria-label={labels.progressTitle}
              >
                <span className="block h-full rounded-full bg-gold-500" style={{ width: `${(count / JUZ_COUNT) * 100}%` }} />
              </span>
            </>
          ) : (
            <span className="block text-sm text-muted">{labels.accountNone}</span>
          )}
          {state.finished.length > 0 && (
            <span className="mt-1 block text-xs text-muted">{fill(labels.completedCount, { n: f.n(state.finished.length) })}</span>
          )}
        </span>
        <ArrowIcon className="size-4 shrink-0 text-muted rtl:-scale-x-100" />
      </Link>
    </section>
  );
}
