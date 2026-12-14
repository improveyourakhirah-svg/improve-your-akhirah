/**
 * Verse-by-verse translation recordings from EveryAyah.com, one MP3 per verse (SSSVVV.mp3),
 * played after the Arabic for the languages chosen under "Listen" in the reading toolbar.
 * - English: Saheeh International (the text we show), read by Ibrahim Walk.
 * - Urdu: Fateh Muhammad Jalandhry (the text we show), read by Shamshad Ali Khan.
 *   (EveryAyah's other Urdu recording, Farhat Hashmi, is a slow word-for-word lesson.)
 * Both recordings start (and some end) with up to 2 s of silence: see trim-audio.ts.
 * Licence: EveryAyah publishes no terms; see docs/SOURCES.md §2 and §7.
 */
export const translationVoices = {
  ur: { name: "Shamshad Ali Khan", folder: "translations/urdu_shamshad_ali_khan_46kbps" },
  en: { name: "Ibrahim Walk", folder: "English/Sahih_Intnl_Ibrahim_Walk_192kbps" },
} as const;

export type TranslationLang = keyof typeof translationVoices;

/** The order translations are read in: the order they appear under each verse. */
export const TRANSLATION_ORDER: readonly TranslationLang[] = ["ur", "en"];

export function translationAudioUrl(lang: TranslationLang, surah: number, verse: number): string {
  const pad = (n: number) => String(n).padStart(3, "0");
  return `https://everyayah.com/data/${translationVoices[lang].folder}/${pad(surah)}${pad(verse)}.mp3`;
}
