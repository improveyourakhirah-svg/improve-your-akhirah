"use client";

import Link from "next/link";
import { type RefObject, useCallback, useDeferredValue, useEffect, useId, useRef, useState } from "react";
import { CloseIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, SearchIcon } from "@/components/icons";
import { fill } from "@/lib/format";
import { asciiDigits, normalizeArabic, normalizeLatin } from "@/lib/text-match";

export type NameCard = {
  n: number;
  /** The number in the locale's digits. */
  numberText: string;
  ar: string;
  translit: string;
  /** Meaning in the page language (none on the Arabic page). */
  meaning?: string;
  /** Searchable meanings in every language, so an English word also works on the Urdu page. */
  search: string;
  ref?: { label: string; href: string };
};

/** The recitation, if there is one (see lib/names-audio.ts): one file, and where each name starts and ends. */
export type NamesAudioProps = {
  src: string;
  /** "Recited by …", in the page language. */
  credit: string;
  /** [start, end] in seconds for names 1–99; null where the recording doesn't recite that name. */
  times: ([number, number] | null)[];
};

export type NamesAudioLabels = {
  playAll: string;
  play: string;
  pause: string;
  playName: string;
  previous: string;
  next: string;
  nowPlaying: string;
  follow: string;
  close: string;
  loading: string;
  error: string;
};

type Mode = "all" | "one";

/** The 99 Names as cards, with a filter by name, meaning or number, and (when there is a recording) audio. */
export function NamesList({
  names,
  locale,
  labels,
  audio,
  audioLabels,
}: {
  names: NameCard[];
  locale: string;
  labels: { search: string; placeholder: string; noResults: string; count: string; numberLabel: string };
  audio?: NamesAudioProps;
  audioLabels: NamesAudioLabels;
}) {
  const [query, setQuery] = useState("");
  const deferred = asciiDigits(useDeferredValue(query.trim()));
  const inputId = useId();
  const audioRef = useRef<HTMLAudioElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const player = useNamesPlayer(audio, names, audioRef, progressRef);

  const qLatin = normalizeLatin(deferred);
  const qArabic = normalizeArabic(deferred);
  const qLower = deferred.toLowerCase();
  const filtered = deferred
    ? names.filter(
        (x) =>
          String(x.n) === deferred ||
          (qLatin && normalizeLatin(x.translit).includes(qLatin)) ||
          (qArabic && normalizeArabic(x.ar).includes(qArabic)) ||
          x.search.toLowerCase().includes(qLower),
      )
    : names;

  return (
    <div className={player.mode ? "pb-28" : undefined}>
      {audio && (
        <div className="mb-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => (player.mode === "all" ? player.toggle() : player.playFrom(player.firstName, "all"))}
            className="btn btn-gold"
          >
            {player.mode === "all" && player.playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}
            {player.mode === "all" && player.playing ? audioLabels.pause : audioLabels.playAll}
          </button>
          <p className="text-xs text-muted">{audio.credit}</p>
        </div>
      )}

      <div className="relative mx-auto max-w-xl">
        <label htmlFor={inputId} className="sr-only">
          {labels.search}
        </label>
        <SearchIcon className="pointer-events-none absolute inset-s-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={labels.placeholder}
          autoComplete="off"
          className="glass min-h-13 w-full rounded-full ps-12 pe-5 text-base text-ink placeholder:text-muted/80 focus:border-gold-500 focus:outline-none"
        />
      </div>
      <p role="status" className="mt-3 text-center text-sm text-muted">
        {deferred ? fill(labels.count, { n: new Intl.NumberFormat(locale).format(filtered.length) }) : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="mt-8 text-center text-muted">{labels.noResults}</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((x) => {
            const isCurrent = player.mode !== null && player.current === x.n;
            const canPlay = Boolean(audio?.times[x.n - 1]);
            return (
              <li
                key={x.n}
                id={`name-${x.n}`}
                data-active={isCurrent || undefined}
                className="name-card glass flex min-w-0 scroll-mt-24 flex-col rounded-2xl p-4 text-center"
              >
                <span className="flex min-h-11 items-center justify-between gap-2">
                  <span className="star-badge shrink-0">
                    <span aria-hidden="true">{x.numberText}</span>
                    <span className="sr-only">{fill(labels.numberLabel, { n: x.numberText })}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-1">
                    {x.ref && (
                      <Link
                        href={x.ref.href}
                        className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-semibold text-accent underline-offset-4 hover:underline"
                      >
                        {x.ref.label}
                      </Link>
                    )}
                    {canPlay && (
                      <button
                        type="button"
                        onClick={() => (isCurrent && player.mode === "one" ? player.toggle() : player.playFrom(x.n, "one"))}
                        aria-pressed={isCurrent && player.playing}
                        aria-label={fill(audioLabels.playName, { name: x.translit })}
                        title={fill(audioLabels.playName, { name: x.translit })}
                        className="verse-play shrink-0"
                      >
                        {isCurrent && player.playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
                      </button>
                    )}
                  </span>
                </span>
                <span lang="ar" dir="rtl" className="font-quran mt-1 block text-4xl leading-[1.8] text-ink">
                  {x.ar}
                </span>
                <span lang="en" dir="ltr" className="font-heading block text-xl font-bold text-accent">
                  {x.translit}
                </span>
                {x.meaning && <span className="mt-1 block text-sm leading-relaxed text-muted">{x.meaning}</span>}
              </li>
            );
          })}
        </ul>
      )}

      {audio && (
        <audio
          ref={audioRef}
          src={audio.src}
          preload="none"
          onPlay={() => player.setPlaying(true)}
          onPause={() => player.setPlaying(false)}
          onPlaying={() => player.setStatus("idle")}
          onWaiting={() => player.setStatus("loading")}
          onError={() => player.mode && player.setStatus("error")}
          onEnded={() => player.setPlaying(false)}
        />
      )}

      {audio && player.mode && (
        <PlayerBar player={player} progressRef={progressRef} names={names} labels={audioLabels} />
      )}
    </div>
  );
}

/* ---------------- Playback ---------------- */

function useNamesPlayer(
  audio: NamesAudioProps | undefined,
  names: NameCard[],
  audioRef: RefObject<HTMLAudioElement | null>,
  progressRef: RefObject<HTMLSpanElement | null>,
) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [follow, setFollow] = useState(true);
  // Read inside the animation loop without restarting it.
  const live = useRef({ mode, current });
  useEffect(() => {
    live.current = { mode, current };
  }, [mode, current]);

  const times = audio?.times ?? [];
  const playable = names.filter((x) => times[x.n - 1]).map((x) => x.n);
  const firstName = playable[0] ?? 1;

  const playFrom = useCallback(
    (n: number, how: Mode) => {
      const a = audioRef.current;
      const t = audio?.times[n - 1];
      if (!a || !t) return;
      setMode(how);
      setCurrent(n);
      setStatus("idle");
      live.current = { mode: how, current: n };
      a.currentTime = t[0];
      a.play().catch((e: unknown) => {
        // A newer play/pause call interrupted this one: not an error.
        if (!(e instanceof DOMException && e.name === "AbortError")) setStatus("error");
      });
    },
    [audio, audioRef],
  );

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    const { mode: m, current: n } = live.current;
    const t = n ? audio?.times[n - 1] : null;
    // A single name that has finished plays again from its start.
    if (m === "one" && n && t && a.currentTime >= t[1] - 0.05) return playFrom(n, "one");
    a.play().catch(() => {});
  }, [audio, audioRef, playFrom]);

  const step = useCallback(
    (dir: 1 | -1) => {
      const n = live.current.current ?? firstName;
      const i = playable.indexOf(n);
      const next = playable[Math.min(playable.length - 1, Math.max(0, i + dir))];
      if (next) playFrom(next, live.current.mode ?? "one");
    },
    // playable is derived from names and audio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [firstName, playFrom, names, audio],
  );

  const close = useCallback(() => {
    audioRef.current?.pause();
    setMode(null);
    setCurrent(null);
    setStatus("idle");
  }, [audioRef]);

  // While playing: stop a single name at its end, follow the recitation through the names, move the progress bar.
  // An animation-frame loop, because timeupdate fires only about 4 times a second and would clip into the next name.
  useEffect(() => {
    if (!playing || !audio) return;
    let frame = 0;
    const tick = () => {
      const a = audioRef.current;
      const { mode: m, current: n } = live.current;
      if (a && m) {
        const t = a.currentTime;
        if (m === "one" && n) {
          const [start, end] = audio.times[n - 1] ?? [0, 0];
          if (t >= end) {
            a.pause();
            a.currentTime = end;
          }
          setProgress(progressRef.current, (t - start) / (end - start));
        } else if (m === "all") {
          let at = n;
          for (let i = audio.times.length - 1; i >= 0; i--) {
            const span = audio.times[i];
            if (span && t >= span[0]) {
              at = i + 1;
              break;
            }
          }
          if (at && at !== n) {
            live.current = { mode: m, current: at };
            setCurrent(at);
          }
          setProgress(progressRef.current, a.duration ? t / a.duration : 0);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, audio, audioRef, progressRef]);

  // Keep the name being recited in view during "Play all".
  useEffect(() => {
    if (mode !== "all" || !follow || !current) return;
    const el = document.getElementById(`name-${current}`);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }, [mode, follow, current]);

  // Lock-screen and headset controls.
  useEffect(() => {
    if (!mode || !current || !("mediaSession" in navigator)) return;
    const name = names.find((x) => x.n === current);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: name ? `${name.numberText}. ${name.translit}` : "",
      artist: audio?.credit ?? "",
      album: "Improve Your Akhirah",
      artwork: [{ src: "/brand/logo-512.png", sizes: "512x512", type: "image/png" }],
    });
    navigator.mediaSession.setActionHandler("play", () => audioRef.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
  }, [mode, current, names, audio, step, audioRef]);

  // Stop when leaving the page.
  useEffect(() => {
    const a = audioRef.current;
    return () => a?.pause();
  }, [audioRef]);

  return {
    mode,
    current,
    playing,
    setPlaying,
    status,
    setStatus,
    follow,
    setFollow,
    firstName,
    playFrom,
    toggle,
    step,
    close,
  };
}

function setProgress(el: HTMLSpanElement | null, value: number) {
  if (el) el.style.transform = `scaleX(${Math.min(1, Math.max(0, value || 0))})`;
}

type Player = ReturnType<typeof useNamesPlayer>;

/** Floating bar at the bottom of the screen while a name or the whole list is playing (styled like the Quran player). */
function PlayerBar({
  player,
  progressRef,
  names,
  labels,
}: {
  player: Player;
  progressRef: RefObject<HTMLSpanElement | null>;
  names: NameCard[];
  labels: NamesAudioLabels;
}) {
  const name = names.find((x) => x.n === player.current);
  const statusText =
    player.status === "error"
      ? labels.error
      : player.status === "loading"
        ? labels.loading
        : name
          ? fill(labels.nowPlaying, { n: name.numberText, name: name.translit })
          : "";

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-2xl animate-fade-up overflow-hidden rounded-3xl border border-gold-400/30 bg-brand-900/90 text-cream-100 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.7)] backdrop-blur-xl">
        <span aria-hidden="true" className="block h-0.5 bg-white/10">
          <span
            ref={progressRef}
            className="block h-full origin-left bg-linear-to-r from-gold-300 to-gold-500 rtl:origin-right"
            style={{ transform: "scaleX(0)" }}
          />
        </span>
        <div className="flex items-center gap-1 p-2 sm:gap-2 sm:p-3">
          <button type="button" onClick={() => player.step(-1)} aria-label={labels.previous} title={labels.previous} className="icon-btn">
            <PrevIcon className="size-5 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            onClick={player.toggle}
            aria-label={player.playing ? labels.pause : labels.play}
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-gold-200 via-gold-400 to-gold-500 text-brand-900 shadow-[0_8px_20px_-8px_rgb(200_171_104/0.9)] transition-transform duration-300 hover:scale-105"
          >
            {player.playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button type="button" onClick={() => player.step(1)} aria-label={labels.next} title={labels.next} className="icon-btn">
            <NextIcon className="size-5 rtl:-scale-x-100" />
          </button>

          <p
            role="status"
            aria-live="polite"
            className={`min-w-0 flex-1 truncate px-2 text-sm ${player.status === "error" ? "text-gold-300" : "text-cream-100/90"}`}
          >
            {statusText}
          </p>

          {player.mode === "all" && (
            <button
              type="button"
              onClick={() => player.setFollow((f) => !f)}
              aria-pressed={player.follow}
              className="hidden min-h-11 items-center rounded-full px-3 text-xs font-semibold text-cream-100/80 hover:text-gold-300 aria-pressed:text-gold-300 sm:inline-flex"
            >
              {labels.follow}
            </button>
          )}
          <button type="button" onClick={player.close} aria-label={labels.close} title={labels.close} className="icon-btn">
            <CloseIcon className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
