import { bookName, hadithBooks, type HadithBookSlug } from "@/lib/hadith";
import type { PlaceNames } from "@/lib/library";
import { getSurahList } from "@/lib/quran";

/** Surah and hadith book names in the page language, for client components that list saved places. Server-only. */
export function placeNames(locale: string): PlaceNames {
  return {
    surahs: getSurahList().map((s) => (locale === "en" ? s.transliteration : s.nameArabic)),
    books: Object.fromEntries((Object.keys(hadithBooks) as HadithBookSlug[]).map((slug) => [slug, bookName(slug, locale)])),
  };
}
