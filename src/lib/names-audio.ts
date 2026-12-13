/**
 * Recitation of the 99 Names for /tools/names: one continuous recording, with where each name starts and ends.
 * "Play all" plays the whole recording and highlights each name as it is recited; a name's own play button
 * plays just that stretch.
 *
 * ⚠ Not set yet (December 2026): no recording with clear permission to reuse has been found
 * (docs/SOURCES.md §4.5). While `namesAudio` is null the page shows no audio controls.
 *
 * To add the recording, once the reciter or publisher has agreed in writing:
 *  1. Put the file in public/audio/names/ (an .mp3 or .m4a, about 64–96 kbps mono is plenty).
 *  2. Fill in `namesAudio` below. `times` must have 99 entries, in the order of src/lib/names.ts
 *     (Tirmidhi 3507: "Allah" first, no al-Ahad). If the recording uses another order or list, map its
 *     timings onto ours, and leave a name out (null) if the recording doesn't recite it.
 *  3. Run `node scripts/check-names.mjs`: it checks the timings and that the file exists.
 *  4. Record the recording and its permission in docs/SOURCES.md §4.5.
 */
export type NamesAudio = {
  /** Path under public/, e.g. "/audio/names/asma-ul-husna.mp3". */
  src: string;
  /** Who recites it, shown under the player. */
  reciter: { en: string; ur: string; ar: string };
  /** [start, end] in seconds for names 1–99, in our order; null for a name the recording doesn't include. */
  times: ([start: number, end: number] | null)[];
};

export const namesAudio: NamesAudio | null = null;
