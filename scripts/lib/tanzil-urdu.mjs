/**
 * The Urdu translation shown in the Quran reader: Fateh Muhammad Jalandhry, from Tanzil.net.
 * It is the translation Shamshad Ali Khan reads in the Urdu audio (EveryAyah), so the text on screen
 * matches what is heard. Tanzil terms: non-commercial use, verbatim (never changed), credit and link
 * to tanzil.net. See docs/SOURCES.md §1.2.
 */
export const URDU = {
  key: "ur.jalandhry",
  title: "Fateh Muhammad Jalandhry (Urdu), via Tanzil.net",
  url: "https://tanzil.net/trans/ur.jalandhry",
};

/** Downloads the translation and returns Map("surah:verse" → text), checking it is complete. */
export async function fetchJalandhry(userAgent) {
  const res = await fetch(`https://tanzil.net/trans/?transID=${URDU.key}&type=txt-2`, { headers: { "User-Agent": userAgent } });
  if (!res.ok) throw new Error(`Tanzil ${URDU.key}: ${res.status}`);
  const text = await res.text();
  if (!text.includes("Translator: Fateh Muhammad Jalandhry")) throw new Error("Unexpected Tanzil translation header");
  const lastUpdate = /Last Update: (.+)/.exec(text)?.[1]?.trim() ?? "";
  const verses = new Map();
  for (const line of text.split("\n")) {
    const m = /^(\d+)\|(\d+)\|(.*)$/.exec(line.replace(/\r$/, ""));
    if (m) verses.set(`${m[1]}:${m[2]}`, m[3]);
  }
  if (verses.size !== 6236) throw new Error(`Expected 6236 Urdu verses, got ${verses.size}`);
  return { verses, lastUpdate };
}
