#!/usr/bin/env node
/**
 * Puts the Jalandhry Urdu translation (Tanzil.net) into src/data/quran/surahs/*.json, replacing the
 * previous Urdu text and its footnotes (Jalandhry has none), and records it in sources.json.
 *
 *   node scripts/import-urdu-jalandhry.mjs   (npm run data:quran-urdu)
 *
 * scripts/import-quran.mjs does the same at the end of a full import.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fetchJalandhry, URDU } from "./lib/tanzil-urdu.mjs";

const OUT = path.join(process.cwd(), "src", "data", "quran");

export async function applyJalandhry(userAgent) {
  const { verses: urdu, lastUpdate } = await fetchJalandhry(userAgent);
  const files = (await readdir(path.join(OUT, "surahs"))).filter((f) => f.endsWith(".json"));
  if (files.length !== 114) throw new Error(`Expected 114 surah files, found ${files.length}`);
  for (const file of files) {
    const p = path.join(OUT, "surahs", file);
    const data = JSON.parse(await readFile(p, "utf8"));
    data.verses = data.verses.map((v) => {
      const ur = urdu.get(`${data.surah}:${v.n}`);
      if (ur === undefined) throw new Error(`No Urdu for ${data.surah}:${v.n}`);
      const verse = { ...v, ur };
      delete verse.urNotes; // Jalandhry has no footnotes; the old ones belonged to another translation
      return verse;
    });
    await writeFile(p, JSON.stringify(data));
  }
  const sourcesPath = path.join(OUT, "sources.json");
  const sources = JSON.parse(await readFile(sourcesPath, "utf8"));
  sources.translations.ur = { ...URDU, version: lastUpdate, lastUpdate };
  await writeFile(sourcesPath, JSON.stringify(sources, null, 2));
  console.log(`Urdu: ${URDU.title} (${lastUpdate}) written to ${files.length} surahs.`);
}

// Run directly (not when imported by import-quran.mjs).
if (process.argv[1]?.endsWith("import-urdu-jalandhry.mjs")) {
  applyJalandhry("improve-your-akhirah-importer/0.1").catch((err) => {
    console.error("Import failed:", err.message);
    process.exit(1);
  });
}
