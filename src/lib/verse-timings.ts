/** Word timings for one surah's chapter recording, as served by /api/quran/timings/[reciter]/[surah]. */
export type SurahTimings = {
  /** One MP3 for the whole surah. */
  audio: string;
  /**
   * Keyed by verse number: where the verse starts and ends (ms), how many words it has, and each stretch of
   * recitation in time order as [word position (1-based), start, end]. A reciter who goes back over a phrase
   * gives the same positions again.
   */
  verses: Record<string, { start: number; end: number; count: number; words: [number, number, number][] }>;
};
