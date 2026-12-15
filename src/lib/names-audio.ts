/**
 * Recitation of the 99 Names for /tools/names: one continuous recording, with where each name starts and ends.
 * "Play all" plays the whole recording and highlights each name as it is recited; a name's own play button
 * plays just that stretch.
 *
 * ⚠ Placeholder (15 Dec 2026): a computer voice, not a qari. The clips are from yasinULLAH/islamic-audio-library
 * (CC0), made with Microsoft Edge text-to-speech (voice ar-SA-HamedNeural); we joined them into one file in our
 * order with a one-second pause between names. That library has no clip for "Allah" (name 1), so we made one with
 * the same tool and voice (edge-tts 7.4.2, rate -30% so it isn't rushed); its extra al-Ahad is left out.
 * See docs/SOURCES.md §4.5. Replace it with a human recitation when one is cleared.
 *
 * To replace it with a recording, once the reciter or publisher has agreed in writing:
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

export const namesAudio: NamesAudio | null = {
  src: "/audio/names/asma-ul-husna-tts.mp3",
  reciter: {
    en: "a computer voice (text-to-speech), for now, until a qari's recitation is added",
    ur: "کمپیوٹر (ٹیکسٹ ٹو اسپیچ)، عارضی طور پر، جب تک کسی قاری کی تلاوت شامل نہ ہو",
    ar: "حاسوبي مؤقت (تحويل النص إلى كلام)، إلى أن تُضاف تلاوة قارئ",
  },
  // prettier-ignore
  times: [
    [0.3, 0.73], [1.73, 2.59], [3.59, 4.37], [5.37, 5.99], [6.99, 7.95], [8.95, 9.63],
    [10.63, 11.37], [12.37, 13.22], [14.22, 15.14], [16.14, 16.94], [17.94, 18.8], [19.8, 20.58],
    [21.58, 22.27], [23.27, 24.1], [25.1, 25.9], [26.9, 27.67], [28.67, 29.56], [30.56, 31.27],
    [32.27, 33.09], [34.09, 34.77], [35.77, 36.41], [37.41, 38.01], [39.01, 39.62], [40.62, 41.25],
    [42.25, 42.96], [43.96, 44.61], [45.61, 46.35], [47.35, 48.09], [49.09, 49.73], [50.73, 51.26],
    [52.26, 52.97], [53.97, 54.69], [55.69, 56.39], [57.39, 58.08], [59.08, 59.82], [60.82, 61.53],
    [62.53, 63.1], [64.1, 64.82], [65.82, 66.52], [67.52, 68.27], [69.27, 69.98], [70.98, 71.66],
    [72.66, 73.4], [74.4, 75.03], [76.03, 76.74], [77.74, 78.51], [79.51, 80.27], [81.27, 82.03],
    [83.03, 83.86], [84.86, 85.64], [86.64, 87.32], [88.32, 88.85], [89.85, 90.59], [91.59, 92.16],
    [93.16, 93.94], [94.94, 95.54], [96.54, 97.22], [98.22, 98.93], [99.93, 100.45], [101.45, 102.24],
    [103.24, 103.98], [104.98, 105.76], [106.76, 107.28], [108.28, 109.03], [110.03, 110.84], [111.84, 112.66],
    [113.66, 114.44], [115.44, 115.94], [116.94, 117.6], [118.6, 119.33], [120.33, 121.11], [122.11, 122.83],
    [123.83, 124.48], [125.48, 126.14], [127.14, 127.78], [128.78, 129.51], [130.51, 131.12], [132.12, 133.09],
    [134.09, 134.55], [135.55, 136.28], [137.28, 138.12], [139.12, 139.73], [140.73, 141.4], [142.4, 143.43],
    [144.43, 146.04], [147.04, 147.85], [148.85, 149.58], [150.58, 151.21], [152.21, 152.88], [153.88, 154.56],
    [155.56, 156.04], [157.04, 157.7], [158.7, 159.17], [160.17, 160.89], [161.89, 162.56], [163.56, 164.29],
    [165.29, 166.03], [167.03, 167.7], [168.7, 169.35],
  ],
};
