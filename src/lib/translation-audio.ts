/**
 * Verse-by-verse translation recordings from EveryAyah.com, one MP3 per verse (SSSVVV.mp3),
 * played after the Arabic for the languages chosen under "Listen" in the reading toolbar.
 * - English: Saheeh International (the text we show), read by Ibrahim Walk.
 * - Urdu: read by Shamshad Ali Khan. It is not the Junagarhi text we show, so the player says so.
 *   (EveryAyah's other Urdu recording, Farhat Hashmi, is a slow word-for-word lesson.)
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
