/**
 * Finds a phrase inside an Arabic text (a hadith or a verse) and returns the exact words from that text,
 * with its own diacritics. Used for Duas & Azkar, so every dua is quoted from our Quran and hadith data
 * instead of being typed in by hand. Pure (no file access), so scripts/check-duas.mjs can import it too.
 *
 * Matching ignores diacritics, Quranic marks, punctuation and verse numbers, and folds spelling variants
 * (أ إ آ ٱ → ا, ؤ ئ → ء, ى → ي), so search phrases can be typed plainly.
 */
import type { Dua } from "@/lib/duas";
import type { HadithRef } from "@/lib/hadith";

/** Skipped when matching: harakat, Quranic marks, tatweel, direction marks, punctuation, verse brackets and digits. */
const SKIP = /[ً-ٰٟۖ-ۭـ‎‏،؛.,:"'؟!()«»{}﴿﴾٠-٩ـ-]/;
/** Marks that belong to the letter before them, so a span that ends on a letter keeps its harakat. */
const MARK = /[ً-ٰٟۖ-ۜ۟-۪ۨ-ۭ]/;

function fold(c: string): string {
  if ("أإآٱ".includes(c)) return "ا";
  if ("ؤئ".includes(c)) return "ء";
  if (c === "ى") return "ي";
  return c;
}

/** The text in matching form, plus where each matching character sits in the original. */
function index(text: string): { norm: string; at: number[] } {
  let norm = "";
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (SKIP.test(c)) continue;
    if (/\s/.test(c)) {
      if (!norm || norm.endsWith(" ")) continue;
      norm += " ";
    } else norm += fold(c);
    at.push(i);
  }
  return { norm, at };
}

export function normalizeArabic(text: string): string {
  return index(text).norm.trim();
}

/** Removes direction marks and stray quotes, and tidies spaces. */
function tidy(s: string): string {
  return s
    .replace(/[‎‏"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The words of `text` from `start` up to the end of `end` (searched after `start`), or just the `start`
 * phrase when there is no end. `toEnd` instead runs from `start` (or the beginning) to the end of the text.
 * Returns null when a phrase isn't found.
 */
export function arabicSpan(text: string, opts: { start?: string; end?: string; toEnd?: boolean }): string | null {
  const { norm, at } = index(text);
  const start = opts.start ? normalizeArabic(opts.start) : "";
  const from = start ? norm.indexOf(start) : 0;
  if (from < 0) return null;
  if (opts.toEnd) return tidy(text.slice(at[from]));
  let last: number;
  if (opts.end) {
    const end = normalizeArabic(opts.end);
    const e = norm.indexOf(end, from + start.length);
    if (e < 0) return null;
    last = e + end.length - 1;
  } else {
    if (!start) return null;
    last = from + start.length - 1;
  }
  let stop = at[last] + 1;
  while (stop < text.length && MARK.test(text[stop])) stop++;
  return tidy(text.slice(at[from], stop));
}

/** Arabic-Indic digits, for verse-end markers ﴿١٢﴾. */
export function arabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

/**
 * A dua's Arabic, quoted from its source. Data access is passed in (the page reads src/data through
 * lib/hadith and lib/quran; scripts/check-duas.mjs reads the files itself).
 * Quran: verses from..to; the first may start at `start`, the last may stop at `end`; a verse quoted to its
 * end gets its number ﴿n﴾. Throws if the source or a phrase is missing, so a bad entry fails the build.
 */
export function duaArabic(
  dua: Dua,
  data: { hadithArabic: (ref: HadithRef) => string | undefined; verses: (surah: number) => string[] },
): string {
  const fail = (why: string): never => {
    throw new Error(`Dua "${dua.id}": ${why}`);
  };
  const src = dua.source;
  if ("hadith" in src) {
    const text = data.hadithArabic(src.hadith) ?? fail(`hadith ${src.hadith.book} ${src.hadith.n} not found`);
    return src.parts
      .map(([start, end]) => arabicSpan(text, { start, end }) ?? fail(`"${start}…${end ?? ""}" not found`))
      .join(" ");
  }
  const { surah, from, to = from, start, end } = src.quran;
  const all = data.verses(surah);
  const out: string[] = [];
  for (let n = from; n <= to; n++) {
    const verse = all[n - 1] ?? fail(`Quran ${surah}:${n} not found`);
    const s = n === from ? start : undefined;
    const e = n === to ? end : undefined;
    const text = e ? arabicSpan(verse, { start: s, end: e }) : arabicSpan(verse, { start: s, toEnd: true });
    out.push((text ?? fail(`phrase not found in Quran ${surah}:${n}`)) + (e ? "" : ` ﴿${arabicDigits(n)}﴾`));
  }
  return out.join(" ");
}
