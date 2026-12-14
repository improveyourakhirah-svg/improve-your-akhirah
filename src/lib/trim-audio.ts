"use client";

/**
 * Translation recordings (EveryAyah) often begin with up to 2 s of silence, and some end with up to
 * half a second, which leaves an awkward pause between the Arabic and the translation. This fetches a
 * recording (EveryAyah allows cross-origin reads), decodes it, and finds where speech starts and ends,
 * so the player can start and stop there. The same bytes are then played from memory, so nothing is
 * downloaded twice.
 *
 * Speech in these files sits above about -30 dB and the leading noise below -45 dB, so "speech" is
 * 100 ms or more of audio louder than -35 dB, measured in 50 ms windows.
 */
export type Trimmed = {
  src: string;
  start: number;
  end: number;
  /** The stretches of speech (s), split at pauses of 0.15 s or more: used to time the words. */
  voiced: [number, number][];
};

const THRESHOLD = 10 ** (-35 / 20);
const WINDOW_S = 0.05;
const MIN_WINDOWS = 2;
const LEAD_S = 0.08; // keep a breath of silence before the first word
const TAIL_S = 0.2; // and after the last
const KEEP = 12; // decoded files kept in memory
const PAUSE_WINDOWS = 3; // 0.15 s of quiet between words counts as a pause

const cache = new Map<string, Promise<Trimmed>>();
let decoder: OfflineAudioContext | null = null;

/** Runs of loud windows, joined across gaps shorter than a pause, as [start, end] in seconds. */
function voicedStretches(loud: boolean[], start: number, end: number): [number, number][] {
  const out: [number, number][] = [];
  let runStart = -1;
  let quiet = 0;
  loud.forEach((on, i) => {
    if (on) {
      if (runStart < 0) runStart = i;
      quiet = 0;
    } else if (runStart >= 0 && ++quiet >= PAUSE_WINDOWS) {
      out.push([runStart * WINDOW_S, (i - quiet + 1) * WINDOW_S]);
      runStart = -1;
      quiet = 0;
    }
  });
  if (runStart >= 0) out.push([runStart * WINDOW_S, (loud.length - quiet) * WINDOW_S]);
  return out
    .map(([a, b]): [number, number] => [Math.max(a, start), Math.min(b, end)])
    .filter(([a, b]) => b - a >= 0.1);
}

function speechBounds(buffer: AudioBuffer): { start: number; end: number; voiced: [number, number][] } {
  const data = buffer.getChannelData(0);
  const size = Math.max(1, Math.round(buffer.sampleRate * WINDOW_S));
  const loud: boolean[] = [];
  for (let i = 0; i < data.length; i += size) {
    let sum = 0;
    const stop = Math.min(data.length, i + size);
    for (let j = i; j < stop; j++) sum += data[j] * data[j];
    loud.push(Math.sqrt(sum / (stop - i)) > THRESHOLD);
  }
  const sustained = (i: number, dir: 1 | -1) => {
    for (let k = 0; k < MIN_WINDOWS; k++) if (!loud[i + k * dir]) return false;
    return true;
  };
  const first = loud.findIndex((_, i) => sustained(i, 1));
  let last = -1;
  for (let i = loud.length - 1; i >= 0; i--) {
    if (sustained(i, -1)) {
      last = i;
      break;
    }
  }
  if (first < 0 || last < first) return { start: 0, end: buffer.duration, voiced: [[0, buffer.duration]] }; // nothing clear: play it all
  const start = Math.max(0, first * WINDOW_S - LEAD_S);
  const end = Math.min(buffer.duration, (last + 1) * WINDOW_S + TAIL_S);
  return { start, end, voiced: voicedStretches(loud, start, end) };
}

async function load(url: string): Promise<Trimmed> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(String(res.status));
  const bytes = await res.arrayBuffer();
  const src = URL.createObjectURL(new Blob([bytes], { type: res.headers.get("Content-Type") ?? "audio/mpeg" }));
  try {
    decoder ??= new OfflineAudioContext(1, 1, 44100);
    const buffer = await decoder.decodeAudioData(bytes.slice(0));
    return { src, ...speechBounds(buffer) };
  } catch {
    return { src, start: 0, end: Infinity, voiced: [] }; // couldn't analyse it: play the whole file
  }
}

/**
 * Where to play a translation recording from, and until when. Falls back to the original URL, whole,
 * if it can't be fetched (the media element then reports any real error).
 */
export function trimmed(url: string): Promise<Trimmed> {
  let p = cache.get(url);
  if (!p) {
    p = load(url).catch((): Trimmed => ({ src: url, start: 0, end: Infinity, voiced: [] }));
    cache.set(url, p);
    // Keep memory small: forget (and free) the oldest files.
    while (cache.size > KEEP) {
      const [oldUrl, old] = cache.entries().next().value!;
      cache.delete(oldUrl);
      void old.then((t) => t.src.startsWith("blob:") && URL.revokeObjectURL(t.src));
    }
  }
  return p;
}
