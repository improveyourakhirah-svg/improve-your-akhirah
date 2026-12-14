/**
 * Verse-by-verse recitations from EveryAyah.com (https://everyayah.com/recitations_ayat.html).
 * One MP3 per verse, so the verse being played is the verse to highlight; no timing data needed.
 * `qfId` is the same reciter's Quran Foundation chapter recitation, which has word timings: when those load,
 * the player uses that recording instead and highlights each word (see /api/quran/timings).
 */
export const reciters = [
  { id: "alafasy", name: "Mishary Rashid Alafasy", nameAr: "مشاري راشد العفاسي", folder: "Alafasy_128kbps", qfId: 7 },
  { id: "husary", name: "Mahmoud Khalil Al-Husary", nameAr: "محمود خليل الحصري", folder: "Husary_128kbps", qfId: 6 },
  { id: "abdulbasit", name: "Abdul Basit Abdus Samad", nameAr: "عبد الباسط عبد الصمد", folder: "Abdul_Basit_Murattal_192kbps", qfId: 2 },
  { id: "minshawi", name: "Mohamed Siddiq Al-Minshawi", nameAr: "محمد صديق المنشاوي", folder: "Minshawy_Murattal_128kbps", qfId: 9 },
  { id: "sudais", name: "Abdur-Rahman As-Sudais", nameAr: "عبد الرحمن السديس", folder: "Abdurrahmaan_As-Sudais_192kbps", qfId: 3 },
  { id: "muaiqly", name: "Maher Al-Muaiqly", nameAr: "ماهر المعيقلي", folder: "Maher_AlMuaiqly_64kbps", qfId: 159 },
  { id: "shuraim", name: "Saud Ash-Shuraim", nameAr: "سعود الشريم", folder: "Saood_ash-Shuraym_128kbps", qfId: 10 },
] as const;

export type ReciterId = (typeof reciters)[number]["id"];

export const defaultReciter: ReciterId = "alafasy";

export function verseAudioUrl(reciterId: string, surah: number, verse: number): string {
  const reciter = reciters.find((r) => r.id === reciterId) ?? reciters[0];
  const pad = (n: number) => String(n).padStart(3, "0");
  return `https://everyayah.com/data/${reciter.folder}/${pad(surah)}${pad(verse)}.mp3`;
}
