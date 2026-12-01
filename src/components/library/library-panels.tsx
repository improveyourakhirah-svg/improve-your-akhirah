"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ArrowIcon, BookmarkIcon, BookIcon, CloseIcon, NoteIcon, ScrollIcon } from "@/components/icons";
import type { NoteLabels } from "@/components/library/note-sync";
import { fill } from "@/lib/format";
import {
  listBookmarks,
  listNotes,
  listProgress,
  placeLabel,
  removeBookmark,
  type Bookmark,
  type LibraryKind,
  type Note,
  type PlaceNames,
  type Progress,
} from "@/lib/library";
import { getSupabase } from "@/lib/supabase/client";

export type LibraryLabels = Dictionary["library"];

const KIND_ICON = { quran: BookIcon, hadith: ScrollIcon } as const;
/** Bookmarks shown before "Show all". */
const FIRST_BOOKMARKS = 10;

function useLabel(locale: string, names: PlaceNames, labels: LibraryLabels) {
  const nf = new Intl.NumberFormat(locale);
  return (p: { kind: LibraryKind; ref: string }) => placeLabel(p, names, labels, (n) => nf.format(n));
}

/** "Continue reading", bookmarks and notes, for the My account page. */
export function MyLibrary({
  locale,
  names,
  labels,
  noteLabels,
}: {
  locale: string;
  names: PlaceNames;
  labels: LibraryLabels;
  noteLabels: NoteLabels;
}) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState<Progress[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [showAllNotes, setShowAllNotes] = useState(false);
  const [error, setError] = useState("");
  const label = useLabel(locale, names, labels);

  useEffect(() => {
    let stale = false;
    Promise.all([listProgress(), listBookmarks(), listNotes()])
      .then(([p, b, n]) => {
        if (stale) return;
        setProgress(p);
        setBookmarks(b);
        setNotes(n);
        setState("ready");
      })
      .catch(() => !stale && setState("error"));
    return () => {
      stale = true;
    };
  }, []);

  async function remove(b: Bookmark) {
    setError("");
    setBookmarks((list) => list.filter((x) => x !== b));
    try {
      await removeBookmark(b.kind, b.ref);
    } catch {
      setBookmarks((list) => [...list, b].sort((x, y) => y.created_at.localeCompare(x.created_at)));
      setError(labels.syncError);
    }
  }

  if (state === "loading") return <p className="text-sm text-muted" aria-busy="true">{labels.loading}</p>;
  if (state === "error") return <p className="text-sm text-ink" role="alert">{labels.syncError}</p>;

  const shown = showAll ? bookmarks : bookmarks.slice(0, FIRST_BOOKMARKS);
  return (
    <div className="space-y-6">
      <section aria-labelledby="lib-continue">
        <h2 id="lib-continue" className="font-bold text-ink">
          {labels.continueReading}
        </h2>
        {progress.length ? (
          <ul className="mt-2 space-y-2">
            {progress.map((p) => {
              const Icon = KIND_ICON[p.kind];
              return (
                <li key={p.kind}>
                  <Link
                    href={`/${locale}${p.path}`}
                    className="flex min-h-14 items-center gap-3 rounded-2xl border border-line px-4 py-2 transition-colors hover:border-gold-500"
                  >
                    <Icon className="size-5 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted">{p.kind === "quran" ? labels.quran : labels.hadith}</span>
                      <span className="block truncate font-semibold text-ink">{label(p)}</span>
                    </span>
                    <ArrowIcon className="size-4 shrink-0 text-muted rtl:-scale-x-100" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted">{labels.noProgress}</p>
        )}
      </section>

      <section aria-labelledby="lib-bookmarks">
        <h2 id="lib-bookmarks" className="font-bold text-ink">
          {labels.bookmarks}
        </h2>
        {error && (
          <p role="alert" className="mt-1 text-sm text-ink">
            {error}
          </p>
        )}
        {bookmarks.length ? (
          <>
            <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
              {shown.map((b) => {
                const place = label(b);
                return (
                  <li key={`${b.kind}:${b.ref}`} className="flex items-center gap-1 ps-4 pe-1">
                    <BookmarkIcon className="size-4 shrink-0 fill-current text-gold-600 dark:text-gold-300" />
                    <Link href={`/${locale}${b.path}`} className="min-h-12 min-w-0 flex-1 truncate px-2 py-3 text-sm font-semibold text-ink hover:text-accent">
                      {place}
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove(b)}
                      aria-label={fill(labels.removeBookmark, { place })}
                      title={labels.remove}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
                    >
                      <CloseIcon className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
            {!showAll && bookmarks.length > FIRST_BOOKMARKS && (
              <button type="button" onClick={() => setShowAll(true)} className="chip mt-3">
                {fill(labels.showAll, { n: new Intl.NumberFormat(locale).format(bookmarks.length) })}
              </button>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">{labels.noBookmarks}</p>
        )}
      </section>

      <section aria-labelledby="lib-notes">
        <h2 id="lib-notes" className="font-bold text-ink">
          {noteLabels.notes}
        </h2>
        {notes.length ? (
          <>
            {/* Notes are edited or deleted where they were written, so a stray tap here can't lose one. */}
            <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
              {(showAllNotes ? notes : notes.slice(0, FIRST_BOOKMARKS)).map((n) => (
                <li key={`${n.kind}:${n.ref}`}>
                  <Link href={`/${locale}${n.path}`} className="group flex min-h-12 items-start gap-3 px-4 py-3">
                    <NoteIcon className="mt-0.5 size-4 shrink-0 text-gold-600 dark:text-gold-300" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink group-hover:text-accent">{label(n)}</span>
                      <span dir="auto" className="mt-0.5 line-clamp-2 block text-sm break-words text-muted">
                        {n.body}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {!showAllNotes && notes.length > FIRST_BOOKMARKS && (
              <button type="button" onClick={() => setShowAllNotes(true)} className="chip mt-3">
                {fill(labels.showAll, { n: new Intl.NumberFormat(locale).format(notes.length) })}
              </button>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">{noteLabels.noNotes}</p>
        )}
      </section>
    </div>
  );
}

/** A "Continue reading" link at the top of the Quran or Hadith index, for signed-in readers with progress. */
export function ContinueBanner({
  kind,
  locale,
  names,
  labels,
}: {
  kind: LibraryKind;
  locale: string;
  names: PlaceNames;
  labels: LibraryLabels;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [place, setPlace] = useState<Progress | null>(null);
  const label = useLabel(locale, names, labels);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    let stale = false;
    listProgress()
      .then((rows) => !stale && setPlace(rows.find((r) => r.kind === kind) ?? null))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [user, kind]);

  if (!user || !place) return null;
  const Icon = KIND_ICON[kind];
  return (
    <Link
      href={`/${locale}${place.path}`}
      className="glass card-premium mx-auto mb-6 flex max-w-xl items-center gap-3 rounded-2xl px-4 py-3"
    >
      <Icon className="size-6 shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted">{labels.continueReading}</span>
        <span className="block truncate font-bold text-ink">{label(place)}</span>
      </span>
      <ArrowIcon className="size-5 shrink-0 text-gold-600 rtl:-scale-x-100 dark:text-gold-300" />
    </Link>
  );
}
