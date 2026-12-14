"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CloseIcon, HeadphonesIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, SlidersIcon } from "@/components/icons";
import { fill, formatNumber } from "@/lib/format";
import { placePopover } from "@/lib/place-popover";
import {
  applyPrefsToReader,
  parsePrefs,
  readPrefsRaw,
  savePrefs,
  SIZE_MAX,
  SIZE_MIN,
  SIZE_STEP,
  subscribePrefs,
  type ReaderPrefs,
} from "@/lib/reader-prefs";
import { reciters, verseAudioUrl } from "@/lib/reciters";
import { trimmed } from "@/lib/trim-audio";
import type { SurahTimings } from "@/lib/verse-timings";
import {
  TRANSLATION_ORDER,
  translationAudioUrl,
  translationVoices,
  type TranslationLang,
} from "@/lib/translation-audio";

export type ReaderLabels = {
  translations: string;
  urdu: string;
  english: string;
  textSize: string;
  smaller: string;
  larger: string;
  notesError: string;
  copied: string;
  linkCopied: string;
  copyFailed: string;
  goToVerse: string;
  go: string;
  playSurah: string;
  play: string;
  pause: string;
  previous: string;
  next: string;
  reciter: string;
  repeat: string;
  once: string;
  times: string;
  speed: string;
  follow: string;
  close: string;
  nowPlaying: string;
  loading: string;
  error: string;
  options: string;
  bismillah: string;
  listen: string;
  readingSettings: string;
  highlightWords: string;
  listenTranslations: string;
  listenHint: string;
};

/** What is playing within a verse: the Arabic recitation or one of the translations. */
type Part = "ar" | TranslationLang;

const REPEAT_OPTIONS = [1, 2, 3, 5, 10, 0];
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

/**
 * Sticky reading toolbar (translations, text size, play) plus the floating audio player.
 * Verses are server-rendered; this component drives them through the DOM:
 * it toggles data attributes on #reader, listens for clicks on [data-play-verse],
 * marks the playing verse with data-active and the part being read (Arabic, Urdu
 * or English) with data-speaking.
 */
export function ReaderControls({
  locale,
  surah,
  surahName,
  totalVerses,
  hasBismillah,
  labels,
}: {
  locale: string;
  surah: number;
  surahName: string;
  totalVerses: number;
  hasBismillah: boolean;
  labels: ReaderLabels;
}) {
  const raw = useSyncExternalStore(subscribePrefs, readPrefsRaw, () => null);
  const prefs = useMemo(() => parsePrefs(raw, locale), [raw, locale]);
  const prefsRef = useRef(prefs);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const update = useCallback(
    (patch: Partial<ReaderPrefs>) => {
      const next = { ...parsePrefs(readPrefsRaw(), locale), ...patch };
      prefsRef.current = next;
      savePrefs(next);
    },
    [locale],
  );

  // Keep the reader's translation visibility and text size in sync with saved prefs.
  useEffect(() => {
    const el = document.getElementById("reader");
    if (el) applyPrefsToReader(el, parsePrefs(readPrefsRaw(), locale));
  }, [raw, locale]);

  /* ---------------- Audio ----------------
   * Two players:
   * - chapterRef: the reciter's whole-surah recording with word timings (Quran Foundation). Each verse is a
   *   stretch of it; playing on into the next verse is seamless, and the word being recited is highlighted.
   * - audioRef ("clip"): one file per verse (EveryAyah) for the Bismillah, the translations, and the Arabic
   *   whenever timings are missing (source unreachable, or a verse whose words don't line up).
   */
  const audioRef = useRef<HTMLAudioElement>(null);
  const chapterRef = useRef<HTMLAudioElement>(null);
  const modeRef = useRef<"clip" | "chapter">("clip");
  /** The chapter stretch being played: verse bounds and its words' times (ms), plus the word spans. */
  const chapterVerse = useRef<{
    seq: number;
    start: number;
    end: number;
    words: [number, number, number][];
    spans: HTMLElement[];
  } | null>(null);
  /** Which start() the clip's current file belongs to, so its "finished" is acted on only once. */
  const clipSeq = useRef(0);
  const wordRef = useRef<HTMLElement | null>(null);
  const timings = useRef(new Map<string, Promise<SurahTimings | null>>());
  /** Timings that have arrived, so a play can start without waiting (keeps the tap's permission to play). */
  const timingsReady = useRef(new Map<string, SurahTimings | null>());
  const startSeq = useRef(0);
  /** Where the speech in the playing translation recording ends (s): it stops there, skipping trailing silence. */
  const clipEnd = useRef(Infinity);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const verseRef = useRef(0);
  const partRef = useRef<Part>("ar");
  const playsLeft = useRef(1);
  const playingRef = useRef(false);

  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [verse, setVerse] = useState(0);
  const [part, setPart] = useState<Part>("ar");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [showOptions, setShowOptions] = useState(false);
  const optionsId = useId();
  const goId = useId();
  const goInputRef = useRef<HTMLInputElement>(null);
  const listenLabelId = useId();
  const settingsId = useId();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  /** Scrolls to a verse, flashes it and moves focus there (also used for #v-N links). */
  const goTo = useCallback((n: number) => {
    const el = document.getElementById(`v-${n}`);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.removeAttribute("data-flash");
    void el.offsetWidth; // restart the flash animation
    el.setAttribute("data-flash", "true");
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    history.replaceState(null, "", `#v-${n}`);
  }, []);

  // Open at the verse in the URL (#v-255), on load and when the hash changes.
  useEffect(() => {
    const fromHash = () => {
      const m = /^#v-(\d+)$/.exec(window.location.hash);
      if (m) goTo(Number(m[1]));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [goTo]);

  /** Arabic plus the translations currently shown, without footnote markers. */
  const shareTextFor = useCallback((n: number) => {
    const li = document.getElementById(`v-${n}`);
    const root = document.getElementById("reader");
    if (!li || !root) return "";
    const parts = [li.querySelector(".quran-text")?.textContent?.trim() ?? ""];
    for (const lang of ["ur", "en"] as const) {
      if (root.dataset[lang === "ur" ? "trUr" : "trEn"] !== "true") continue;
      const p = li.querySelector(`.tr-${lang} > p`);
      if (!p) continue;
      const clone = p.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".fn-ref").forEach((sup) => sup.remove());
      parts.push((clone.textContent ?? "").replace(/\s+/g, " ").trim());
    }
    return parts.filter(Boolean).join("\n\n");
  }, []);

  // Pop-ups opened from a button (each verse's "⋯" menu, reading settings): place them beside it.
  useEffect(() => {
    const isOurs = (el: EventTarget | null): el is HTMLElement =>
      el instanceof HTMLElement && el.matches(".verse-menu, .reader-pop");
    const invokerOf = (pop: HTMLElement) =>
      document.querySelector<HTMLElement>(`[popovertarget="${CSS.escape(pop.id)}"]`);
    const onToggle = (e: Event) => {
      if (!isOurs(e.target) || (e as ToggleEvent).newState !== "open") return;
      const anchor = invokerOf(e.target);
      if (anchor) placePopover(e.target, anchor);
      e.target.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
    };
    // A fixed pop-up would drift away from its verse while the page scrolls: close the menus.
    const onScroll = () =>
      document.querySelectorAll<HTMLElement>(".verse-menu:popover-open").forEach((m) => m.hidePopover());
    // Choosing a menu item closes the menu and hands focus back to "⋯" first (capture phase, before the
    // item's own handler), so a dialog it opens returns focus to a visible button.
    const onClick = (e: MouseEvent) => {
      const menu = (e.target as Element).closest?.(".verse-menu");
      if (!isOurs(menu) || !(e.target as Element).closest("button")) return;
      invokerOf(menu)?.focus({ preventScroll: true });
      menu.hidePopover();
    };
    document.addEventListener("toggle", onToggle, true); // "toggle" doesn't bubble
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("toggle", onToggle, true);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  // Copy and share buttons rendered next to each verse.
  useEffect(() => {
    const root = document.getElementById("reader");
    if (!root) return;
    const onClick = async (e: MouseEvent) => {
      const target = e.target as Element;
      const copyBtn = target.closest<HTMLElement>("[data-copy-verse]");
      const shareBtn = target.closest<HTMLElement>("[data-share-verse]");
      if (!copyBtn && !shareBtn) return;
      const n = Number(copyBtn ? copyBtn.dataset.copyVerse : shareBtn!.dataset.shareVerse);
      const url = `${window.location.origin}/${locale}/quran/${surah}#v-${n}`;
      const reference = `${surahName} ${surah}:${n}`;
      const text = `${shareTextFor(n)}\n\n(${reference})`;
      try {
        if (shareBtn && typeof navigator.share === "function") {
          await navigator.share({ title: reference, text, url });
          return;
        }
        await navigator.clipboard.writeText(copyBtn ? `${text}\n${url}` : url);
        setToast(copyBtn ? labels.copied : labels.linkCopied);
      } catch (err) {
        // Closing the share sheet is not an error.
        if (!(err instanceof DOMException && err.name === "AbortError")) setToast(labels.copyFailed);
      }
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [locale, surah, surahName, shareTextFor, labels.copied, labels.linkCopied, labels.copyFailed]);

  const srcFor = useCallback(
    (n: number, part: Part, reciter: string) => {
      if (part !== "ar") return translationAudioUrl(part, surah, n);
      return n === 0 ? verseAudioUrl(reciter, 1, 1) : verseAudioUrl(reciter, surah, n);
    },
    [surah],
  );

  /**
   * What plays after this part: the translations chosen under "Listen" (in on-screen order),
   * then the next verse's Arabic. Null at the end of the surah.
   * The Bismillah has no translation audio.
   */
  const nextAfter = useCallback(
    (n: number, part: Part): { n: number; part: Part } | null => {
      const p = prefsRef.current;
      if (n > 0) {
        const from = part === "ar" ? 0 : TRANSLATION_ORDER.indexOf(part) + 1;
        const lang = TRANSLATION_ORDER.slice(from).find((l) => p.listen[l]);
        if (lang) return { n, part: lang };
      }
      return n < totalVerses ? { n: n + 1, part: "ar" } : null;
    },
    [totalVerses],
  );

  /** The element playing (or paused) now. */
  const current = useCallback(() => (modeRef.current === "chapter" ? chapterRef.current : audioRef.current), []);

  /**
   * Hiding a translation never cuts its audio: playback goes on as chosen under "Listen". Once playback
   * stops (Pause, closing the player, the end of the surah), listening to a hidden translation is switched
   * off, since its Listen button is not shown to switch it off later.
   */
  const dropHiddenListening = useCallback(() => {
    const p = parsePrefs(readPrefsRaw(), locale);
    const listen = { ur: p.listen.ur && p.tr.ur, en: p.listen.en && p.tr.en };
    if (listen.ur !== p.listen.ur || listen.en !== p.listen.en) update({ listen });
  }, [locale, update]);

  /** The listener pressed Pause (toolbar, player, a verse's button, or headset/lock screen). */
  const pauseByUser = useCallback(() => {
    current()?.pause();
    dropHiddenListening();
  }, [current, dropHiddenListening]);

  // Tidy listening choices left over from an earlier visit.
  useEffect(() => dropHiddenListening(), [dropHiddenListening]);

  /** This surah's word timings for a reciter: fetched once per page, null if unavailable. */
  const getTimings = useCallback(
    (reciter: string) => {
      let t = timings.current.get(reciter);
      if (!t) {
        t = fetch(`/api/quran/timings/${reciter}/${surah}`, { signal: AbortSignal.timeout(6000) })
          .then((r) => (r.ok ? (r.json() as Promise<SurahTimings | null>) : null))
          .catch(() => null)
          .then((data) => {
            timingsReady.current.set(reciter, data);
            return data;
          });
        timings.current.set(reciter, t);
      }
      return t;
    },
    [surah],
  );

  const clearWord = useCallback(() => {
    wordRef.current?.removeAttribute("data-word");
    wordRef.current = null;
  }, []);

  const start = useCallback(
    async (n: number, part: Part = "ar") => {
      const clip = audioRef.current;
      const chapter = chapterRef.current;
      if (!clip || !chapter) return;
      const seq = ++startSeq.current;
      const p = prefsRef.current;
      verseRef.current = n;
      partRef.current = part;
      // Repeat applies to the Arabic (for memorising); translations are read once, after it.
      playsLeft.current = part !== "ar" || n === 0 ? 1 : p.repeat === 0 ? Infinity : p.repeat;
      chapterVerse.current = null;
      clearWord();
      setActive(true);
      setVerse(n);
      setPart(part);

      const next = nextAfter(n, part);
      const preload = (url: string) => {
        preloadRef.current ??= new Audio();
        preloadRef.current.preload = "auto";
        preloadRef.current.src = url;
      };

      // The Arabic of a verse: from the whole-surah recording when its timings line up with the text.
      if (part === "ar" && n > 0) {
        const t = timingsReady.current.has(p.reciter)
          ? timingsReady.current.get(p.reciter)
          : await getTimings(p.reciter);
        if (seq !== startSeq.current) return; // another verse was asked for meanwhile
        const v = t?.verses[n];
        const spans = [...document.querySelectorAll<HTMLElement>(`#v-${n} .quran-text .w`)];
        if (t && v) {
          clip.pause();
          modeRef.current = "chapter";
          // Word N of the timings is the Nth word span; if the counts differ, highlight the verse only.
          chapterVerse.current = { ...v, seq, spans: spans.length === v.count ? spans : [] };
          if (chapter.getAttribute("src") !== t.audio) chapter.src = t.audio;
          // Already there when playing straight on from the previous verse: no seek, no gap.
          if (Math.abs(chapter.currentTime * 1000 - v.start) > 300) {
            chapter.currentTime = v.start / 1000;
            // Some browsers ignore a seek before the file's details have loaded: seek again once they have.
            if (chapter.readyState === 0) {
              chapter.addEventListener(
                "loadedmetadata",
                () => {
                  if (seq === startSeq.current) chapter.currentTime = v.start / 1000;
                },
                { once: true },
              );
            }
          }
          chapter.playbackRate = p.speed;
          if (chapter.paused) {
            setStatus("loading");
            chapter.play().catch((err: unknown) => {
              if (!(err instanceof DOMException && err.name === "AbortError")) setStatus("error");
            });
          }
          if (next && next.part !== "ar") void trimmed(srcFor(next.n, next.part, p.reciter));
          return;
        }
      }

      chapter.pause();
      modeRef.current = "clip";
      setStatus("loading");
      clipEnd.current = Infinity;
      clipSeq.current = seq;
      if (part === "ar") clip.src = srcFor(n, part, p.reciter);
      else {
        // Translations: start where the speech starts and stop where it ends (no long silences).
        const t = await trimmed(srcFor(n, part, p.reciter));
        if (seq !== startSeq.current) return;
        clip.src = t.src;
        clip.currentTime = t.start;
        if (t.start > 0) {
          clip.addEventListener(
            "loadedmetadata",
            () => {
              if (seq === startSeq.current && clip.currentTime < t.start) clip.currentTime = t.start;
            },
            { once: true },
          );
        }
        clipEnd.current = t.end;
      }
      clip.playbackRate = p.speed;
      clip.play().catch((err: unknown) => {
        // AbortError just means another verse was requested before this one started.
        if (!(err instanceof DOMException && err.name === "AbortError")) setStatus("error");
      });
      // Warm up what plays next so playback flows without a gap.
      const ready = timingsReady.current.get(p.reciter);
      if (next?.part === "ar" && ready?.verses[next.n]) {
        if (chapter.getAttribute("src") !== ready.audio) {
          chapter.preload = "auto";
          chapter.src = ready.audio;
        }
      } else if (next?.part === "ar") preload(srcFor(next.n, next.part, p.reciter));
      else if (next) void trimmed(srcFor(next.n, next.part, p.reciter));
    },
    [srcFor, nextAfter, getTimings, clearWord],
  );

  /**
   * A verse (or a play of it) has finished: repeat it, or go on to what comes next. `seq` is the start()
   * the finished audio belongs to: the same end can be reported twice (the speech ends right at the end of
   * the file), and acting on both would skip the next part.
   */
  const finished = useCallback(
    (seq: number) => {
      if (seq !== startSeq.current) return;
      playsLeft.current -= 1;
      const chapter = modeRef.current === "chapter" ? chapterRef.current : null;
      if (playsLeft.current > 0) {
        const el = current();
        if (!el) return;
        el.currentTime = chapter && chapterVerse.current ? chapterVerse.current.start / 1000 : 0;
        el.play().catch(() => setStatus("error"));
        return;
      }
      const next = nextAfter(verseRef.current, partRef.current);
      // Leaving the surah recording (for a translation, or the end): stop it right at the verse's end.
      if (chapter && next?.part !== "ar") chapter.pause();
      chapterVerse.current = null;
      if (next) void start(next.n, next.part);
      else {
        current()?.pause();
        clearWord();
        setPlaying(false);
        dropHiddenListening();
      }
    },
    [current, nextAfter, start, clearWord, dropHiddenListening],
  );

  // While audio plays: highlight the Arabic word being recited (from the recording's word timings),
  // move the progress bar, and notice the end of the verse or translation.
  useEffect(() => {
    const chapter = chapterRef.current;
    const clip = audioRef.current;
    if (!chapter || !clip) return;
    let frame = 0;
    const light = (span: HTMLElement | null) => {
      if (span === wordRef.current) return;
      wordRef.current?.removeAttribute("data-word");
      span?.setAttribute("data-word", "true");
      wordRef.current = span;
    };
    const tick = () => {
      const words = prefsRef.current.words;
      if (modeRef.current === "chapter" && chapterVerse.current) {
        const v = chapterVerse.current;
        const ms = chapter.currentTime * 1000;
        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, (ms - v.start) / (v.end - v.start)))})`;
        }
        if (words && v.spans.length) {
          const w = v.words.find(([, a, b]) => ms >= a && ms < b);
          if (w) light(v.spans[w[0] - 1] ?? null); // between words: keep the last one lit
        } else light(null);
        if (ms >= v.end) finished(v.seq);
      } else if (modeRef.current === "clip") {
        light(null);
        if (clip.currentTime >= clipEnd.current) {
          clipEnd.current = Infinity;
          finished(clipSeq.current);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (chapter.paused && clip.paused) cancelAnimationFrame(frame);
    };
    for (const el of [chapter, clip]) {
      el.addEventListener("play", run);
      el.addEventListener("pause", stop);
    }
    return () => {
      cancelAnimationFrame(frame);
      for (const el of [chapter, clip]) {
        el.removeEventListener("play", run);
        el.removeEventListener("pause", stop);
      }
    };
  }, [finished]);

  // Fetch the timings ahead of the first play, once the page is idle (cached on the server for everyone).
  useEffect(() => {
    const later = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const id = later(() => void getTimings(prefsRef.current.reciter));
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id);
  }, [getTimings]);

  const firstVerse = hasBismillah ? 0 : 1;

  const togglePlay = useCallback(() => {
    const audio = current();
    if (!audio) return;
    if (!active) return void start(firstVerse);
    if (audio.paused) audio.play().catch(() => setStatus("error"));
    else pauseByUser();
  }, [active, current, firstVerse, start, pauseByUser]);

  const step = useCallback(
    (delta: number) => {
      const n = Math.min(totalVerses, Math.max(firstVerse, verseRef.current + delta));
      void start(n);
    },
    [firstVerse, start, totalVerses],
  );

  function onError() {
    if (!active || modeRef.current !== "clip") return;
    // A missing translation file shouldn't stop the surah: move on to what comes next.
    const next = partRef.current !== "ar" ? nextAfter(verseRef.current, partRef.current) : null;
    if (next) void start(next.n, next.part);
    else setStatus("error");
  }

  function onChapterError() {
    if (!active || modeRef.current !== "chapter") return;
    // The surah recording won't load: play this reciter verse by verse instead, without word highlighting.
    timings.current.set(prefsRef.current.reciter, Promise.resolve(null));
    timingsReady.current.set(prefsRef.current.reciter, null);
    void start(verseRef.current, partRef.current);
  }

  function close() {
    startSeq.current++;
    dropHiddenListening();
    audioRef.current?.pause();
    chapterRef.current?.pause();
    chapterVerse.current = null;
    clearWord();
    setActive(false);
    setShowOptions(false);
    document.querySelectorAll("#reader [data-active]").forEach((el) => el.removeAttribute("data-active"));
    document.querySelectorAll("#reader [data-speaking]").forEach((el) => el.removeAttribute("data-speaking"));
  }

  // Clicks on the play buttons rendered next to each verse.
  useEffect(() => {
    const root = document.getElementById("reader");
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element).closest<HTMLElement>("[data-play-verse]");
      if (!button) return;
      const n = Number(button.dataset.playVerse);
      if (n === verseRef.current && playingRef.current) pauseByUser();
      else void start(n);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [pauseByUser, start]);

  // Highlight and follow the verse being recited.
  useEffect(() => {
    if (!active) return;
    document.querySelectorAll("#reader [data-active]").forEach((el) => el.removeAttribute("data-active"));
    const el = document.getElementById(`v-${verse}`);
    if (!el) return;
    el.setAttribute("data-active", "true");
    if (prefsRef.current.follow) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "center",
      });
    }
  }, [verse, active]);

  // Within the playing verse, mark the part being read (Arabic, Urdu or English).
  // Only when translations are read aloud: otherwise the verse highlight says it all.
  useEffect(() => {
    document.querySelectorAll("#reader [data-speaking]").forEach((el) => el.removeAttribute("data-speaking"));
    if (!active || !(prefs.listen.ur || prefs.listen.en)) return;
    const target = document.getElementById(`v-${verse}`)?.querySelector(part === "ar" ? ".quran-text" : `.tr-${part}`);
    target?.setAttribute("data-speaking", "true");
  }, [verse, part, active, prefs.listen.ur, prefs.listen.en]);

  // Reflect playing state on the per-verse buttons (aria-pressed) for screen readers and styling.
  useEffect(() => {
    playingRef.current = playing;
    document.querySelectorAll<HTMLElement>("#reader [data-play-verse]").forEach((b) => {
      b.setAttribute("aria-pressed", String(playing && Number(b.dataset.playVerse) === verse));
    });
  }, [playing, verse]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = prefs.speed;
    if (chapterRef.current) chapterRef.current.playbackRate = prefs.speed;
  }, [prefs.speed]);

  // Lock-screen / headset controls.
  useEffect(() => {
    if (!active || !("mediaSession" in navigator)) return;
    const reciter = reciters.find((r) => r.id === prefs.reciter) ?? reciters[0];
    const partName = part === "ur" ? ` · ${labels.urdu}` : part === "en" ? ` · ${labels.english}` : "";
    navigator.mediaSession.metadata = new MediaMetadata({
      title: verse === 0 ? `${surahName} · ${labels.bismillah}` : `${surahName} · ${verse}${partName}`,
      artist: part === "ar" ? (locale === "en" ? reciter.name : reciter.nameAr) : translationVoices[part].name,
      album: "Improve Your Akhirah",
      artwork: [{ src: "/brand/logo-512.png", sizes: "512x512", type: "image/png" }],
    });
    navigator.mediaSession.setActionHandler("play", () => void current()?.play());
    navigator.mediaSession.setActionHandler("pause", pauseByUser);
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
  }, [
    active,
    verse,
    part,
    prefs.reciter,
    surahName,
    labels.bismillah,
    labels.urdu,
    labels.english,
    locale,
    step,
    current,
    pauseByUser,
  ]);

  // Stop audio when leaving the page.
  useEffect(() => {
    const audio = audioRef.current;
    const chapter = chapterRef.current;
    return () => {
      audio?.pause();
      chapter?.pause();
    };
  }, []);

  const verseText = verse === 0 ? labels.bismillah : formatNumber(locale, verse);
  const partText = part === "ur" ? ` · ${labels.urdu}` : part === "en" ? ` · ${labels.english}` : "";
  const statusText =
    status === "error"
      ? labels.error
      : status === "loading"
        ? labels.loading
        : fill(labels.nowPlaying, { surah: surahName, n: verseText }) + partText;

  return (
    <>
      {/* Reading toolbar */}
      <div className="sticky top-16 z-40 border-b border-line/60 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <button type="button" onClick={togglePlay} className="btn btn-gold min-h-11 px-5 text-sm">
            {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}
            {playing ? labels.pause : active ? labels.play : labels.playSurah}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={labels.translations} className="flex gap-1">
              {(["ur", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={prefs.tr[lang]}
                  onClick={() => {
                    const shown = !prefs.tr[lang];
                    // Hiding a translation doesn't cut its audio while playing; when nothing is playing,
                    // there is nothing to finish, so listening to it is switched off too.
                    update({
                      tr: { ...prefs.tr, [lang]: shown },
                      ...(shown || playingRef.current ? {} : { listen: { ...prefs.listen, [lang]: false } }),
                    });
                  }}
                  className="chip"
                >
                  {lang === "ur" ? labels.urdu : labels.english}
                </button>
              ))}
            </div>
            {/* Listening is offered only for the translations shown. */}
            {(prefs.tr.ur || prefs.tr.en) && (
              <div role="group" aria-labelledby={listenLabelId} className="flex items-center gap-1">
                <span id={listenLabelId} className="flex items-center gap-1 pe-1 text-xs font-semibold text-muted">
                  <HeadphonesIcon className="size-4" />
                  <span>{labels.listen}</span>
                  <span className="sr-only">{labels.listenTranslations}</span>
                </span>
                {(["ur", "en"] as const)
                  .filter((lang) => prefs.tr[lang])
                  .map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={prefs.listen[lang]}
                      aria-describedby={`${listenLabelId}-hint`}
                      onClick={() => update({ listen: { ...prefs.listen, [lang]: !prefs.listen[lang] } })}
                      className="chip"
                    >
                      {lang === "ur" ? labels.urdu : labels.english}
                    </button>
                  ))}
                <span id={`${listenLabelId}-hint`} className="sr-only">
                  {labels.listenHint}
                </span>
              </div>
            )}
            <button
              type="button"
              popoverTarget={settingsId}
              aria-label={labels.readingSettings}
              title={labels.readingSettings}
              className="chip w-11 justify-center px-0"
            >
              <span aria-hidden="true" className="text-sm font-bold">
                Aa
              </span>
            </button>
            <div
              id={settingsId}
              popover="auto"
              role="dialog"
              aria-label={labels.readingSettings}
              className="reader-pop"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = Number(goInputRef.current?.value);
                  if (!Number.isInteger(n) || n < 1 || n > totalVerses) return;
                  document.getElementById(settingsId)?.hidePopover();
                  goTo(n);
                }}
                className="flex items-center gap-1"
              >
                <label htmlFor={goId} className="sr-only">
                  {labels.goToVerse}
                </label>
                <input
                  ref={goInputRef}
                  id={goId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={totalVerses}
                  placeholder="#"
                  title={labels.goToVerse}
                  className="chip verse-input w-18 justify-center text-center text-ink"
                />
                <button type="submit" className="chip">
                  {labels.go}
                </button>
              </form>
              <div role="group" aria-label={labels.textSize} className="flex gap-1">
                <button
                  type="button"
                  aria-label={labels.smaller}
                  title={labels.smaller}
                  disabled={prefs.size <= SIZE_MIN}
                  onClick={() =>
                    update({
                      size: Math.max(SIZE_MIN, +(prefs.size - SIZE_STEP).toFixed(1)),
                    })
                  }
                  className="chip w-11 justify-center px-0"
                >
                  <span aria-hidden="true" className="text-sm font-bold">
                    A−
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={labels.larger}
                  title={labels.larger}
                  disabled={prefs.size >= SIZE_MAX}
                  onClick={() =>
                    update({
                      size: Math.min(SIZE_MAX, +(prefs.size + SIZE_STEP).toFixed(1)),
                    })
                  }
                  className="chip w-11 justify-center px-0"
                >
                  <span aria-hidden="true" className="text-lg font-bold">
                    A+
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onPlaying={() => setStatus("idle")}
        onWaiting={() => setStatus("loading")}
        onError={onError}
        onEnded={() => finished(clipSeq.current)}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          if (modeRef.current !== "clip") return;
          if (progressRef.current && a.duration) {
            progressRef.current.style.transform = `scaleX(${a.currentTime / Math.min(a.duration, clipEnd.current)})`;
          }
          // The translation's speech is over: skip the silence after it. (Also checked every frame while
          // visible; this covers background tabs, where frames stop.)
          if (a.currentTime >= clipEnd.current) {
            clipEnd.current = Infinity;
            finished(clipSeq.current);
          }
        }}
      />
      <audio
        ref={chapterRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onPlaying={() => setStatus("idle")}
        onWaiting={() => modeRef.current === "chapter" && setStatus("loading")}
        onError={onChapterError}
        onEnded={() => modeRef.current === "chapter" && chapterVerse.current && finished(chapterVerse.current.seq)}
        onTimeUpdate={(e) => {
          // A verse's end, noticed even in a background tab (where frames stop).
          const v = chapterVerse.current;
          if (modeRef.current === "chapter" && v && e.currentTarget.currentTime * 1000 >= v.end) finished(v.seq);
        }}
      />

      {/* Confirmation after copy/share */}
      <p
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 z-50 mx-auto w-fit rounded-full bg-brand-900/95 px-5 py-2.5 text-sm font-semibold text-cream-100 shadow-lg backdrop-blur transition-all duration-300 ${
          active ? "bottom-28" : "bottom-6"
        } ${toast ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
      >
        {toast}
      </p>

      {/* Floating player */}
      {active && (
        <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-2xl animate-fade-up overflow-hidden rounded-3xl border border-gold-400/30 bg-brand-900/90 text-cream-100 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.7)] backdrop-blur-xl">
            <span aria-hidden="true" className="block h-0.5 bg-white/10">
              <span
                ref={progressRef}
                className="block h-full origin-left bg-linear-to-r from-gold-300 to-gold-500 transition-transform duration-200 rtl:origin-right"
                style={{ transform: "scaleX(0)" }}
              />
            </span>

            {showOptions && (
              <div id={optionsId} className="grid gap-3 border-b border-white/10 p-4 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs text-cream-100/70">
                  {labels.reciter}
                  <select
                    value={prefs.reciter}
                    onChange={(e) => {
                      update({ reciter: e.target.value });
                      if (active) void start(verseRef.current, partRef.current);
                    }}
                    className="player-select"
                  >
                    {reciters.map((r) => (
                      <option key={r.id} value={r.id}>
                        {locale === "en" ? r.name : r.nameAr}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs text-cream-100/70">
                  {labels.repeat}
                  <select
                    value={prefs.repeat}
                    onChange={(e) => {
                      const repeat = Number(e.target.value);
                      update({ repeat });
                      if (partRef.current === "ar") playsLeft.current = repeat === 0 ? Infinity : repeat;
                    }}
                    className="player-select"
                  >
                    {REPEAT_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n === 1
                          ? labels.once
                          : n === 0
                            ? "∞"
                            : fill(labels.times, {
                                n: formatNumber(locale, n),
                              })}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs text-cream-100/70">
                  {labels.speed}
                  <select
                    value={prefs.speed}
                    onChange={(e) => update({ speed: Number(e.target.value) })}
                    className="player-select"
                  >
                    {SPEED_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {formatNumber(locale, s)}×
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-3">
                  <input
                    type="checkbox"
                    checked={prefs.follow}
                    onChange={(e) => update({ follow: e.target.checked })}
                    className="size-5 accent-gold-400"
                  />
                  {labels.follow}
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-3">
                  <input
                    type="checkbox"
                    checked={prefs.words}
                    onChange={(e) => update({ words: e.target.checked })}
                    className="size-5 accent-gold-400"
                  />
                  {labels.highlightWords}
                </label>
                <p className="flex gap-2 text-xs leading-relaxed text-cream-100/70 sm:col-span-3">
                  <HeadphonesIcon className="mt-0.5 size-4 shrink-0" />
                  {labels.listenHint}
                </p>
              </div>
            )}

            <div className="flex items-center gap-1 p-2 sm:gap-2 sm:p-3">
              <button type="button" onClick={() => step(-1)} aria-label={labels.previous} className="icon-btn">
                <PrevIcon className="size-5 rtl:-scale-x-100" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? labels.pause : labels.play}
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-gold-200 via-gold-400 to-gold-500 text-brand-900 shadow-[0_8px_20px_-8px_rgb(200_171_104/0.9)] transition-transform duration-300 hover:scale-105"
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button type="button" onClick={() => step(1)} aria-label={labels.next} className="icon-btn">
                <NextIcon className="size-5 rtl:-scale-x-100" />
              </button>

              <p
                role="status"
                aria-live="polite"
                className={`min-w-0 flex-1 truncate px-2 text-sm ${status === "error" ? "text-gold-300" : "text-cream-100/90"}`}
              >
                {statusText}
              </p>

              <button
                type="button"
                onClick={() => setShowOptions((v) => !v)}
                aria-expanded={showOptions}
                aria-controls={optionsId}
                aria-label={labels.options}
                title={labels.options}
                className="icon-btn"
              >
                <SlidersIcon className="size-5" />
              </button>
              <button type="button" onClick={close} aria-label={labels.close} title={labels.close} className="icon-btn">
                <CloseIcon className="size-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
