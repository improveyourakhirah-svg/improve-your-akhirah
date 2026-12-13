/**
 * Checks src/lib/duas.ts (Duas & Azkar) against our own data:
 *  1. Every source exists and every start/end phrase is found, so each dua's Arabic can be quoted exactly
 *     from src/data/hadith or the Quran text (src/data/quran/surahs).
 *  2. Hadith outside Bukhari and Muslim (for the words or for `practice`) are graded Sahih or Hasan by
 *     al-Albani in our data. The page shows every grader's verdict.
 *  3. Ids are unique; every entry has a title (en/ur/ar) and an English and Urdu meaning.
 * Run after editing the duas: `node scripts/check-duas.mjs` (Node >= 22.18, it imports .ts files).
 * Add --print to print every dua's Arabic for proofreading.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { duaArabic } from "../src/lib/arabic-span.ts";
import { duaCategories, duas } from "../src/lib/duas.ts";

const root = process.cwd();
const print = process.argv.includes("--print");

const chapters = new Map();
function hadith({ book, chapter, n }) {
  const key = `${book}/${chapter}`;
  if (!chapters.has(key)) {
    try {
      chapters.set(key, JSON.parse(readFileSync(path.join(root, "src/data/hadith", book, `${chapter}.json`), "utf8")));
    } catch {
      chapters.set(key, []);
    }
  }
  return chapters.get(key).find((x) => x.n === n);
}
const surahs = new Map();
function verses(surah) {
  if (!surahs.has(surah)) {
    const file = path.join(root, "src/data/quran/surahs", `${String(surah).padStart(3, "0")}.json`);
    surahs.set(surah, JSON.parse(readFileSync(file, "utf8")).verses.map((v) => v.ar));
  }
  return surahs.get(surah);
}

let errors = 0;
const fail = (msg) => {
  errors++;
  console.error(`✗ ${msg}`);
};

/** Bukhari and Muslim are accepted as sound; other books need al-Albani's Sahih or Hasan. */
function checkGrade(id, ref, what) {
  const x = hadith(ref);
  if (!x) return fail(`${id}: ${what} ${ref.book} ${ref.n} not found in chapter ${ref.chapter}`);
  if (ref.book === "bukhari" || ref.book === "muslim") return;
  const albani = (x.g ?? []).find(([who]) => who === "Al-Albani")?.[1] ?? "";
  if (!/sahih|hasan/i.test(albani) || /da'?if|mawdu|munkar|shadh/i.test(albani))
    fail(`${id}: ${what} ${ref.book} ${ref.n} is graded "${albani || "—"}" by al-Albani`);
}

const ids = new Set();
for (const d of duas) {
  if (ids.has(d.id)) fail(`duplicate id ${d.id}`);
  ids.add(d.id);
  if (!duaCategories.includes(d.category)) fail(`${d.id}: unknown category ${d.category}`);
  for (const k of ["en", "ur", "ar"]) if (!d.title?.[k]) fail(`${d.id}: missing ${k} title`);
  for (const k of ["en", "ur"]) if (!d.meaning?.[k]) fail(`${d.id}: missing ${k} meaning`);
  if (d.note) for (const k of ["en", "ur", "ar"]) if (!d.note[k]) fail(`${d.id}: note is missing ${k}`);
  if ("hadith" in d.source) checkGrade(d.id, d.source.hadith, "source");
  if (d.practice) checkGrade(d.id, d.practice, "practice");
  try {
    const ar = duaArabic(d, { hadithArabic: (ref) => hadith(ref)?.ar, verses });
    if (print) console.log(`\n[${d.category}] ${d.id}\n${ar}`);
  } catch (e) {
    fail(e.message);
  }
}

if (errors) {
  console.error(`\n${errors} problem(s) found.`);
  process.exit(1);
}
const perCategory = duaCategories.map((c) => `${c} ${duas.filter((d) => d.category === c).length}`).join(", ");
console.log(`✓ ${duas.length} duas quoted from their sources (${perCategory}).`);
