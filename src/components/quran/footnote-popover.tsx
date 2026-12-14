"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CloseIcon } from "@/components/icons";
import { fill } from "@/lib/format";

type Open = { lang: "ur" | "en"; verse: number; n: string; text: string | null; error: boolean };

/** One note out of a verse's notes ("[7] …\n[8] …"); the whole entry if the marker isn't found. */
function pickNote(all: string, n: string): string {
  const notes = all.split(/\n(?=\[\d+\])/);
  const hit = notes.find((note) => note.startsWith(`[${n}]`));
  return (hit ?? all).replace(/^\[\d+\]\s*/, "").trim();
}

/**
 * Opens a translation footnote when its marker ([data-fn] inside #reader) is tapped:
 * a small pop-up beside the marker on wider screens, a sheet from the bottom on phones.
 * Uses the browser's popover (top layer, Esc and tap-outside to close). Notes are fetched
 * per surah and language the first time one is opened.
 */
export function FootnotePopover({
  surah,
  labels,
}: {
  surah: number;
  labels: { footnote: string; urdu: string; english: string; close: string; loading: string; notesError: string };
}) {
  const popRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const cache = useRef(new Map<string, Promise<Record<string, string>>>());
  const [open, setOpen] = useState<Open | null>(null);
  const titleId = useId();

  const position = useCallback(() => {
    const pop = popRef.current;
    const anchor = anchorRef.current;
    if (!pop || !anchor) return;
    if (!window.matchMedia("(min-width: 640px)").matches) {
      pop.style.top = pop.style.left = "";
      return;
    }
    const r = anchor.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = pop;
    const gap = 8;
    const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    const below = r.bottom + gap;
    const top = below + h <= window.innerHeight - 12 ? below : Math.max(12, r.top - h - gap);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }, []);

  const load = useCallback(
    (lang: "ur" | "en", verse: number, n: string) => {
      const url = `/quran/notes/${lang}/${String(surah).padStart(3, "0")}.json`;
      if (!cache.current.has(url)) {
        cache.current.set(
          url,
          fetch(url).then((r) => {
            if (!r.ok) throw new Error(String(r.status));
            return r.json() as Promise<Record<string, string>>;
          }),
        );
      }
      cache.current
        .get(url)!
        .then((notes) => {
          const text = pickNote(notes[String(verse)] ?? "", n);
          setOpen((o) => (o && o.verse === verse && o.n === n && o.lang === lang ? { ...o, text } : o));
        })
        .catch(() => {
          cache.current.delete(url);
          setOpen((o) => (o ? { ...o, error: true } : o));
        });
    },
    [surah],
  );

  // Marker clicks.
  useEffect(() => {
    const root = document.getElementById("reader");
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element).closest<HTMLElement>("[data-fn]");
      const li = btn?.closest<HTMLElement>('li[id^="v-"]');
      if (!btn || !li) return;
      const lang = btn.closest(".tr-ur") ? "ur" : "en";
      const verse = Number(li.id.slice(2));
      const n = btn.dataset.fn!;
      anchorRef.current?.setAttribute("aria-expanded", "false");
      anchorRef.current = btn;
      btn.setAttribute("aria-expanded", "true");
      setOpen({ lang, verse, n, text: null, error: false });
      const pop = popRef.current;
      if (pop && !pop.matches(":popover-open")) pop.showPopover();
      load(lang, verse, n);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [load]);

  // Keep the pop-up beside its marker; move focus into it so the note is read out.
  const openKey = open ? `${open.lang}:${open.verse}:${open.n}` : null;
  useEffect(() => {
    if (!openKey) return;
    position();
    popRef.current?.focus({ preventScroll: true });
    window.addEventListener("scroll", position, { passive: true });
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
    };
  }, [openKey, position]);

  // The note arriving changes the pop-up's height: place it again.
  const shown = open?.text ?? open?.error;
  useEffect(() => {
    if (shown !== undefined) position();
  }, [shown, position]);

  // Closed (Esc, tap outside or the close button): return focus to the marker if it was inside.
  useEffect(() => {
    const pop = popRef.current;
    if (!pop) return;
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== "closed") return;
      const focusWasInside = !document.activeElement || document.activeElement === document.body || pop.contains(document.activeElement);
      setOpen(null);
      anchorRef.current?.setAttribute("aria-expanded", "false");
      if (focusWasInside) anchorRef.current?.focus({ preventScroll: true });
    };
    pop.addEventListener("toggle", onToggle);
    return () => pop.removeEventListener("toggle", onToggle);
  }, []);

  return (
    <div
      ref={popRef}
      popover="auto"
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="fn-pop"
    >
      <div className="flex items-center justify-between gap-2">
        <p id={titleId} className="text-xs font-bold text-muted">
          {open && `${fill(labels.footnote, { n: open.n })} · ${open.lang === "ur" ? labels.urdu : labels.english}`}
        </p>
        <button
          type="button"
          onClick={() => popRef.current?.hidePopover()}
          aria-label={labels.close}
          title={labels.close}
          className="-me-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>
      {open && (
        <p
          lang={open.lang}
          dir={open.lang === "ur" ? "rtl" : "ltr"}
          className={`whitespace-pre-line pb-1 ${open.lang === "ur" ? "font-urdu text-base leading-[2.2]" : "font-sans text-sm leading-relaxed"}`}
          aria-live="polite"
        >
          {open.error ? labels.notesError : (open.text ?? labels.loading)}
        </p>
      )}
    </div>
  );
}
