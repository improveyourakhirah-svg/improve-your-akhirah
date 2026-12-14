/**
 * Estimated word timings for a translation recording, which (unlike the Arabic) comes with none.
 *
 * The recording's sound tells us where the reader speaks and where they pause (`voiced`: the spoken
 * stretches, in seconds). Readers pause between phrases, usually at punctuation, so:
 * 1. each pause is matched to the word boundary at the same point of the text (by length),
 *    preferring a boundary after punctuation;
 * 2. the words between two matched pauses share that stretch of speech in proportion to their length.
 * The highlight can drift by a word inside a long phrase, but it lines up again at every pause.
 */
export type WordTimes = [number, number][];

const PUNCT_BONUS = 0.05; // how much further (as a share of the verse) a boundary after punctuation may be

/** Roughly how long a word takes to say: its letters, plus a little for every word. */
export function wordWeight(word: string): number {
  return word.replace(/[^\p{L}\p{N}]/gu, "").length + 2;
}

export function endsPhrase(word: string): boolean {
  return /[.,;:!?،؛۔؟)\]»”"'’]$/u.test(word);
}

export function estimateWordTimes(weights: number[], punct: boolean[], voiced: [number, number][]): WordTimes {
  const n = weights.length;
  if (!n || !voiced.length) return [];
  const total = weights.reduce((a, b) => a + b, 0);
  // Share of the text spoken by the end of each word.
  const cum: number[] = [];
  weights.reduce((acc, w, i) => (cum[i] = acc + w), 0);
  const textAt = cum.map((c) => c / total);

  const spoken = voiced.reduce((a, [s, e]) => a + (e - s), 0);
  // Match each pause (between voiced[m] and voiced[m+1]) to a word boundary: the last word before it.
  const groups: { first: number; last: number; from: number; to: number }[] = [];
  let firstWord = 0;
  let groupStart = 0; // index into voiced
  let spokenSoFar = 0;
  for (let m = 0; m < voiced.length - 1; m++) {
    spokenSoFar += voiced[m][1] - voiced[m][0];
    const at = spokenSoFar / spoken;
    let best = -1;
    let bestScore = Infinity;
    // Leave at least one word for each side.
    for (let j = firstWord; j < n - 1; j++) {
      const score = Math.abs(textAt[j] - at) - (punct[j] ? PUNCT_BONUS : 0);
      if (score < bestScore) {
        bestScore = score;
        best = j;
      }
    }
    // A pause that matches no boundary well (a breath mid-phrase) is not a phrase break.
    if (best < 0 || Math.abs(textAt[best] - at) > 0.2) continue;
    groups.push({ first: firstWord, last: best, from: voiced[groupStart][0], to: voiced[m][1] });
    firstWord = best + 1;
    groupStart = m + 1;
  }
  groups.push({ first: firstWord, last: n - 1, from: voiced[groupStart][0], to: voiced[voiced.length - 1][1] });

  // Within each phrase, share its time by word length.
  const times: WordTimes = [];
  for (const g of groups) {
    const w = weights.slice(g.first, g.last + 1);
    const sum = w.reduce((a, b) => a + b, 0);
    let t = g.from;
    for (const x of w) {
      const d = ((g.to - g.from) * x) / sum;
      times.push([t, t + d]);
      t += d;
    }
  }
  return times;
}
