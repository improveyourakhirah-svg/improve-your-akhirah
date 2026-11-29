"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { addBookmark, LibraryError, listBookmarks, removeBookmark, saveProgress, type LibraryKind } from "@/lib/library";
import { authEnabled, getSupabase } from "@/lib/supabase/client";

type Labels = { saved: string; removed: string; syncError: string; limit: string };

/** How long a passage must stay at the top of the screen before it counts as "read up to here". */
const PROGRESS_DELAY = 2500;

/**
 * Bookmarks and reading progress for a server-rendered reader (a surah, or a page of a hadith chapter).
 * The reader renders each item as `<li id="{idPrefix}{n}">` with a `<button data-bookmark="{n}">`;
 * this component marks saved items (aria-pressed), toggles them on click, and, for signed-in readers,
 * remembers the item at the top of the screen. Signed-out readers who tap a bookmark go to log in first.
 *
 * @param refPrefix e.g. '2:' (surah 2) or 'bukhari:3:' (Bukhari chapter 3); the item number is appended.
 */
export function ReadingSync({
  kind,
  refPrefix,
  idPrefix,
  locale,
  labels,
}: {
  kind: LibraryKind;
  refPrefix: string;
  idPrefix: "v-" | "h-";
  locale: string;
  labels: Labels;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [toast, setToast] = useState("");
  const saved = useRef(new Set<string>());

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  /** The page path without the language, plus the item's anchor. */
  const pathFor = (n: string) => `${window.location.pathname.slice(locale.length + 1)}#${idPrefix}${n}`;

  const mark = (n: string, on: boolean) =>
    document.querySelectorAll<HTMLElement>(`[data-bookmark="${CSS.escape(n)}"]`).forEach((b) => b.setAttribute("aria-pressed", String(on)));

  // Show which items on this page are already saved.
  useEffect(() => {
    const userId = user?.id;
    if (!userId) {
      saved.current.clear();
      document.querySelectorAll("[data-bookmark]").forEach((b) => b.setAttribute("aria-pressed", "false"));
      return;
    }
    let stale = false;
    listBookmarks(kind, refPrefix)
      .then((rows) => {
        if (stale) return;
        saved.current = new Set(rows.map((r) => r.ref));
        document.querySelectorAll<HTMLElement>("[data-bookmark]").forEach((b) => {
          b.setAttribute("aria-pressed", String(saved.current.has(refPrefix + b.dataset.bookmark)));
        });
      })
      .catch(() => {}); // Buttons stay usable; a click retries.
    return () => {
      stale = true;
    };
  }, [user?.id, kind, refPrefix]);

  // Bookmark buttons (one listener for the whole page).
  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      const button = (e.target as Element).closest<HTMLElement>("[data-bookmark]");
      const n = button?.dataset.bookmark;
      if (!n) return;
      if (!authEnabled) return;
      if (!user) {
        const back = `${window.location.pathname}#${idPrefix}${n}`;
        router.push(`/${locale}/login?next=${encodeURIComponent(back)}`);
        return;
      }
      const ref = refPrefix + n;
      const adding = !saved.current.has(ref);
      // Update straight away, undo if the save fails.
      const show = (on: boolean) => {
        if (on) saved.current.add(ref);
        else saved.current.delete(ref);
        mark(n, on);
      };
      show(adding);
      try {
        if (adding) await addBookmark({ kind, ref, path: pathFor(n) });
        else await removeBookmark(kind, ref);
        setToast(adding ? labels.saved : labels.removed);
      } catch (err) {
        show(!adding);
        setToast(err instanceof LibraryError && err.reason === "limit" ? labels.limit : labels.syncError);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
    // pathFor only reads window.location and props listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, kind, refPrefix, idPrefix, locale, router, labels]);

  // Reading progress: the item nearest the top of the screen, once the reader has stayed there a moment.
  useEffect(() => {
    if (!user) return;
    const items = [...document.querySelectorAll<HTMLElement>(`li[id^="${idPrefix}"]`)].filter((el) =>
      /^\d+$/.test(el.id.slice(idPrefix.length)),
    );
    if (!items.length) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastSaved = "";
    const visible = new Set<HTMLElement>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target as HTMLElement);
          else visible.delete(e.target as HTMLElement);
        }
        // The first item (in page order) inside the band near the top of the screen.
        const top = items.find((el) => visible.has(el));
        if (!top) return;
        const n = top.id.slice(idPrefix.length);
        clearTimeout(timer);
        timer = setTimeout(() => {
          const ref = refPrefix + n;
          if (ref === lastSaved) return;
          lastSaved = ref;
          saveProgress({ kind, ref, path: pathFor(n) }).catch(() => {
            lastSaved = ""; // try again on the next scroll
          });
        }, PROGRESS_DELAY);
      },
      // A band from 10% to 40% down the screen: what the reader is looking at, not what just scrolled past.
      { rootMargin: "-10% 0px -60% 0px" },
    );
    items.forEach((el) => observer.observe(el));
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, kind, refPrefix, idPrefix, locale]);

  return (
    <p
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-28 z-50 mx-auto w-fit max-w-[90vw] rounded-full bg-brand-900 px-5 py-2.5 text-sm font-semibold text-cream-100 shadow-xl transition-opacity duration-300 ${
        toast ? "opacity-100" : "opacity-0"
      }`}
    >
      {toast}
    </p>
  );
}
