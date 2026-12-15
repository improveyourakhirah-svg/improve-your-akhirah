# Data Sources and Licences

Last checked: **21 November 2026**. Every licence below was read on the official page on that date. Where a page failed to load or said nothing, this file says **unverified**; it never fills the gap with a guess.

**Project status:** non-commercial (client decision, Nov 2026). Some sources are fine now but would need permission or replacement if the project becomes commercial. These are marked **⚠ non-commercial only** or **⚠ commercial unclear**. Wherever we could, the recommended source also allows commercial use, so a later switch doesn't force a rebuild.

Legend:
- **Live** = call the API at runtime (server-side, cached).
- **Self-host** = download once, store in our repo or database, serve it ourselves.
- **Compute** = no data needed; calculated in code.

---

## Summary table

| Feature | Recommended | Backup | Mode |
|---|---|---|---|
| Arabic text, Uthmani | Tanzil Uthmani text | Quran Foundation API | Self-host |
| Arabic text, IndoPak | Quran Foundation API (`text_indopak`) | QUL IndoPak script download | Live (cached ≤ 7 days) |
| Urdu translation | **Tanzil: Jalandhry** (⚠ non-commercial; matches the Urdu audio) | QuranEnc Junagarhi | Self-host |
| English translation | QuranEnc: Saheeh International | Quran Foundation API | Self-host |
| Word-by-word + transliteration | Quran Foundation API | QUL word-by-word | Live (cached ≤ 7 days) |
| Tafsir | Quran Foundation API | QuranEnc (As-Saadi Urdu, unverified) | Live (cached ≤ 7 days) |
| Mushaf page view | Quran Foundation page fonts + layout | QUL mushaf layouts + fonts | Bundle (allowed, see terms) |
| Audio + verse timings | Quran Foundation chapter audio (`segments=true`) | EveryAyah / AlQuran Cloud CDN | Live stream |
| Hadith (6 books, Ar/Ur/En, grades) | fawazahmed0/hadith-api | HadithAPI.com | Self-host |
| Prayer times | adhan-js | AlAdhan API | Compute |
| Qibla | adhan-js `Qibla()` + device compass | Map via Leaflet + OpenStreetMap | Compute |
| Hijri calendar | Browser `Intl` (`islamic-umalqura`) | AlAdhan Hijri API | Compute |
| Duas / Azkar | Our own dataset compiled from Quran + Hadith sources | rn0x/Adhkar-json (Arabic only) | Self-host |
| 99 Names | Our own JSON (AlAdhan used as a checked reference) | AlAdhan `asmaAlHusna` | Self-host |
| Zakat calculator | Formula in code; nisab prices entered by admin | none | Compute |
| Tasbeeh | Local state | none | Compute |

---

## 1. Quran

### 1.1 Tanzil Quran text (recommended: Uthmani Arabic)
- **URL:** https://tanzil.net/download/ · licence: https://tanzil.net/docs/text_license
- **Covers:** Arabic Quran text (Uthmani and Simple scripts); text, XML and SQL formats.
- **Licence:** Creative Commons Attribution 3.0. Quote: *"Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED."* It may be used *"in any website or application, provided that its source (Tanzil Project) is clearly indicated"*.
- **Commercial use:** yes. CC BY allows it, and the page puts no limit on it. Attribution and an unmodified text are required.
- **Key / rate limit:** none (file download).
- **Mode:** self-host. Store the file exactly as downloaded, with its copyright header.
- **In use (25 Nov 2026):** *Simple Clean* v1.1 (standard spelling, no diacritics), for **Arabic search only**. The reader still shows the QuranEnc Uthmani text. Stored verbatim with its notice in `src/data/quran/tanzil-simple-clean.txt` (`npm run data:quran-search`). `scripts/build-search-index.mjs` copies the verses unchanged into `public/search/quran-ar.json`, together with the notice. Normalisation happens only in memory while matching, and results show the text unchanged. The search page credits Tanzil and links to tanzil.net, as the licence requires.

### 1.2 Tanzil translations (⚠ non-commercial only)
- **URL:** https://tanzil.net/trans/
- **Covers:** 100+ translations in about 50 languages, including Urdu (e.g. Jalandhry, Junagarhi) and English (Sahih International, Pickthall, Yusuf Ali). Also English transliteration.
- **Licence:** *"The translations provided at this page are for non-commercial purposes only."* Commercial use needs *"necessary permission from the translator or the publisher."* A site using more than three translations must link back to the page.
- **Mode:** self-host.
- **In use (14 Dec 2026):** **Fateh Muhammad Jalandhry (`ur.jalandhry`, last updated 24 Dec 2010)** is the reader's Urdu translation, replacing QuranEnc's Junagarhi. Reason: the Urdu audio (Shamshad Ali Khan, §2) reads Jalandhry, and the client wants the text on screen to match what is heard exactly. Stored verbatim in the surah files by `scripts/import-urdu-jalandhry.mjs` (`npm run data:quran-urdu`, also run by `npm run data:quran`). Credited with "via Tanzil.net" on the reader and search pages. Jalandhry has no footnotes, so the Urdu footnotes (Junagarhi's) were removed.
- ⚠ **If the site ever becomes commercial**, this needs permission from the translation's rights holder, or a switch back to a translation whose licence allows it (and a matching recording).

### 1.3 QuranEnc (recommended: Urdu and English translations)
- **URL:** https://quranenc.com · API: https://quranenc.com/en/home/api/
- **Covers:** Urdu: Muhammad Junagarhi, Dr. Muhammad Luqman Al-Salafi. English: Saheeh International (Noor International), Rowwad Translation Center, Hilali & Khan. Formats: XML, CSV, Excel, SQLite, JSON API.
- **Licence:** *"Contents of the translations can be downloaded and re-published, subject to these Terms and Policies"*. The conditions are:
  - no modification, addition or deletion of the content
  - clearly credit the publisher and QuranEnc.com
  - mention the version number
  - keep the translation's own information
  - update to the latest version
  - *"Inappropriate advertisements must not be included when displaying translations"*
- **Commercial use:** ⚠ not stated either way. Fine for now. Email QuranEnc before any commercial launch.
- **Key / rate limit:** *"No authentication is required and CORS is open."* No rate limit stated.
- **Mode:** self-host. Record the version, and re-check for updates each quarter.
- **Unverified:** whether the Urdu As-Saadi tafsir is listed (only a page summary mentioned it).

### 1.4 Quran Foundation API (Quran.com API v4) (recommended: IndoPak, word-by-word, tafsir, audio timings, mushaf fonts)
- **URL:** https://api-docs.quran.foundation · terms: https://api-docs.quran.foundation/legal/developer-terms/ (updated 2026-11-20)
- **Covers:** Quran text in several scripts (including IndoPak), translations, word-by-word translation and transliteration, tafsir, recitations with audio URLs and timing data, and mushaf page fonts.
- **Access:** a Developer Console account and OAuth2 *client credentials*. The token lasts 1 hour. **The client secret must stay on the server**, so all calls go through our Next.js server. Pre-live has only Al-Fatihah and Al-Baqarah. **Production needs approved access.**
- **Licence:** a free, *"non-exclusive, revocable, non-transferable"* licence to build *"Applications that provide beneficial Quranic experiences"*.
- **Commercial use:** yes. *"A Developer may charge for an Application, … display advertising, accept donations"*.
- **Restrictions:**
  - **Redistribution:** no *"Selling, sublicensing, or redistributing Quran Foundation Content or raw API data"*. Putting it *"in a public source-code repository, package, or other downloadable data file is redistribution."*
  - **Caching:** no caching longer than **1 week**, except through their Content Sync, for font/Mushaf bundles, or for user offline audio downloads.
  - **Offline audio:** users may keep downloaded audio *"with no 1-week limit"*, in private storage.
  - **Fonts and Mushaf images:** may be bundled with the app if we keep an active Developer Console account and credit Quran Foundation.
  - **AI:** no training of AI models on the content.
  - **Attribution:** "Quran data provided by Quran Foundation", plus a named credit for each translation, tafsir and reciter.
- **Rate limits:** not published (the terms treat the values as confidential). Handle HTTP 429 with backoff.
- **Mode:** live, server-side, with Next.js caching set to revalidate within **7 days**. **Never commit their data to git.**
- **Verse timing:** `GET /chapter_recitations/{id}/{chapter}?segments=true` returns, for each verse, `timestamp_from`/`timestamp_to` plus word segments `[word_index, start_ms, end_ms]`. This drives verse **and** word highlighting.

### 1.5 QUL (Quranic Universal Library, by Tarteel) (backup)
- **URL:** https://qul.tarteel.ai/resources
- **Covers:**
  - 220 translations (22 of them word-by-word)
  - 115 tafsirs
  - 11 transliterations
  - 28 mushaf layouts
  - 30 scripts (Madani, IndoPak, Uthmani)
  - 26 fonts
  - 131 recitations (58 with timestamps)
- **Licence:** **unverified.** The site says resources are *"intended for you to download and package with your own project; no API is available"*. Its credits say most resources were *"created or curated by the community"*, and the fonts and images come from the King Fahd Complex. The Tarteel terms page (https://www.tarteel.ai/terms) did not render. Ask Tarteel before using QUL in production.
- **Key / rate limit:** none (downloads).

### 1.6 fawazahmed0/quran-api (backup, translations and Roman Urdu)
- **URL:** https://github.com/fawazahmed0/quran-api
- **Covers:** 440+ translations in about 98 languages, including Latin-script editions (useful as Roman Urdu search input). Served from the jsDelivr CDN.
- **Licence:** Unlicense (public domain) for the repo. **⚠ That does not cover the rights of the translations it contains.** Some translations were OCR'd and *"may contain mistakes"*.
- **Key / rate limit:** none; the README says *"No Rate limits"*.

### 1.7 AlQuran Cloud API (backup)
- **URL:** https://alquran.cloud/api · terms: https://alquran.cloud/terms-and-conditions (updated 13 Nov 2026)
- **Licence:**
  - Quran text: *"You may use, store and show the text freely."*
  - Translations and recitations: *"remain the copyright of their translators and reciters."*
  - Audio: may be used *"for personal and educational use"*, but *"If you put them in a commercial product, the reciters may ask you to remove them."* ⚠
- **Key / rate limit:** *"None of them needs an account or an API key."* There is a soft per-IP limit on requests per second (number not stated). They ask: *"Please cache audio on your side."*

### 1.8 Mushaf page images (status)
- quran.com-images (https://github.com/quran/quran.com-images): the code is GPL, but *"the actual fonts and pages … belong to the King Fahd Quran Complex"*. No open licence for the images.
- King Fahd Complex (https://qurancomplex.gov.sa): the fonts section is marked "coming soon"; the footer says "All rights reserved". No published font licence.
- quran_android: the code is GPL-3.0 with a request to keep use *"for non-profit purposes only"*. The data is *"typically … CC BY-NC-ND"*.
- **Decision:** build the page view from **Quran Foundation page fonts and layout data**, whose terms explicitly allow bundling. Do not take images from apps.

---

## 2. Audio

| Source | Covers | Licence / terms | Commercial | Key | Mode |
|---|---|---|---|---|---|
| **Quran Foundation recitations** (recommended) | Many reciters; chapter audio with verse + word timings | Developer Terms (see 1.4); credit each reciter; offline download allowed with conditions | Yes | OAuth (server) | Stream audio URLs; fetch timings server-side |
| **EveryAyah.com** (backup) https://everyayah.com/recitations_ayat.html | Verse-by-verse MP3s for ~40 reciters (Alafasy, Husary, Abdul Basit, Minshawi, Sudais…); Urdu translation audio; timing files | **No terms published** (unverified) | ⚠ unclear | None | Stream, verse files (playing one file per verse means no timing data is needed) |
| **AlQuran Cloud / Islamic Network CDN** (backup) https://alquran.cloud/cdn | Verse MP3s at 32–192 kbps for ~15 reciters | Personal/educational use; reciters may ask commercial products to remove | ⚠ | None | Stream |
| **MP3Quran** https://mp3quran.net/api | Large reciter list (full surahs) | API page is a bare file index; **no terms found** | ⚠ unclear | None | Not recommended until terms are found |

**Translation audio (built 14 Dec 2026):** with Urdu and/or English chosen under "Listen" in the reading toolbar, the reader plays each verse's Arabic, then those translations in on-screen order (Urdu, then English). Files are streamed from EveryAyah, one per verse (`SSSVVV.mp3`); set in `src/lib/translation-audio.ts`.
- **English:** `English/Sahih_Intnl_Ibrahim_Walk_192kbps`, Saheeh International (the text we show), read by Ibrahim Walk. Translation only (Ayat al-Kursi is about 41 s).
- **Urdu:** `translations/urdu_shamshad_ali_khan_46kbps`, read by Shamshad Ali Khan. Translation only (Ayat al-Kursi is about 56 s). EveryAyah doesn't name the translation; it is **Fateh Muhammad Jalandhry's**, which is now the text we show (§1.2). Evidence (14 Dec 2026): an Audible listing pairs his voice with Jalandhry's translation, and across 8 Urdu translations on Tanzil, the length of each verse's recording follows Jalandhry's text most closely (correlation 0.990 in Al-Baqarah 1–80 and 0.956 in Ya-Sin, against 0.83–0.96 for the others). To be confirmed by ear by the client.
- **Word timings:** none exist for these recordings, so translations are highlighted as a whole while read.
- **Silences:** most English files start with 0.5–2 s of silence, and some files in both languages end with up to 0.6 s. `src/lib/trim-audio.ts` fetches each file (EveryAyah allows cross-origin reads), finds where the speech starts and ends (sound above -35 dB for at least 100 ms), and plays only that part, keeping 0.08 s before and 0.2 s after.
- **Not used:** `translations/urdu_farhat_hashmi`, a slow word-for-word lesson (the Bismillah alone is about 2 minutes).
- **Licence:** EveryAyah publishes no terms (checked 14 Dec 2026; the only contact is https://quran.zendesk.com/hc/en-us). Open question 4 in §7 covers these recordings too. Credit both readers on the credits page.

**Word highlighting (built 14 Dec 2026):** the reader plays each reciter's Quran Foundation chapter recording (`/chapter_recitations/{id}/{surah}?segments=true`, ids in `src/lib/reciters.ts`) and highlights the Arabic word being recited.
- Fetched on our server by `/api/quran/timings/[reciter]/[surah]` with the production keys, cached with `cacheLife("days")` (expires after 7 days, their limit), never written to the repo.
- Word N of the timings is the Nth word of our Arabic text (QuranEnc Uthmani; the ۞ marker is not a word). Checked on several surahs and reciters: they agree except 2:181 and 36:22, where the counts differ; such verses get verse highlighting only.
- If the timings or the recording can't be loaded, the player falls back to EveryAyah verse files (no word highlighting). The Bismillah and the translations always come from EveryAyah.
- Audio files are served from download.quranicaudio.com (the URLs Quran Foundation returns). Credit Quran Foundation and each reciter.

**Highlighting method:** use Quran Foundation timings. As a fallback, play EveryAyah's one-file-per-verse audio, where the verse being played *is* the verse to highlight. **Repeat/memorise** works with either: loop a verse or a verse range N times.

---

## 3. Hadith

| Source | Books | Languages | Grades | Licence | Commercial | Key | Mode |
|---|---|---|---|---|---|---|---|
| **fawazahmed0/hadith-api** (recommended) https://github.com/fawazahmed0/hadith-api | Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah, Malik, 40 Nawawi, 40 Qudsi | Arabic, English, **Urdu (all 7 major books)**, + others | **Yes**: a `grades` array per hadith (Al-Albani, Zubair Ali Zai, Shuaib Al Arnaut, …), and coverage varies by book | Unlicense: *"free and unencumbered software released into the public domain"* | Repo: yes. **⚠ The English/Urdu translations inside it are third-party works with their own rights** | None; *"No Rate limits"* | Self-host (import into DB) |
| **HadithAPI.com** (backup) https://hadithapi.com | Major books | Arabic, Urdu, English: *"We are providing hadiths in arabic, urdu and english languages."* | Not stated | No licence or terms page found; *"free for everyone"* | ⚠ unclear | Free key on registration | Live or one-time import |
| **Sunnah.com API** https://github.com/sunnah-com/api | Many collections | Arabic, English | Yes (on site) | **Unverified**: the developer page returned 403 and the docs returned 404 | Unknown | Key on request | Not used until verified |
| **Open-Hadith-Data** https://github.com/mhashim6/Open-Hadith-Data | 9 books incl. Musnad Ahmad, Darimi | Arabic only | No | ODbL / Database Contents License | Yes (share-alike for the database) | None | Backup Arabic source |
| **AhmedBaset/hadith-json** | 17 books | Arabic, English (scraped from Sunnah.com) | No | **No licence** | No | n/a | **Do not use** |

**Data quality found during import (25 Nov 2026), fawazahmed0/hadith-api@1:**

| Book | Hadith | Missing Arabic | Missing English | Missing Urdu |
|---|---|---|---|---|
| Bukhari | 7,583 | 9 | 9 | **570** |
| Muslim | 7,481 | 203 | 203 | 105 |
| Abu Dawud | 5,274 | 2 | 2 | 1 |
| Tirmidhi | 3,989 | 74 | 72 | 67 |
| Nasa'i | 5,683 | 86 | 86 | **1,891 (33%)** |
| Ibn Majah | 4,342 | 5 | 3 | 14 |

- **Gradings:** present for Abu Dawud, Tirmidhi, Nasa'i and Ibn Majah, with several graders per hadith (Al-Albani, Zubair Ali Zai, Shuaib Al Arnaut, Muhammad Muhyi Al-Din Abdul Hamid). There are none for Bukhari and Muslim.
- **Chapter titles** exist only in English, in every edition. Arabic and Urdu titles are still needed: write them and have them reviewed, or take them from a licensed source.
- **Muslim's Urdu edition** is ordered differently, so languages are merged by hadith number. A spot check of narrator names gave about 92% agreement; the misses are mostly where the Urdu shortens the chain.
- **About 1% of hadith have no chapter reference**; the importer places them by each chapter's number range.
- **Urdu quality:** Bukhari #1's Urdu starts mid-sentence ("کو حمیدی نے…", missing "ہم"). Urdu needs a review pass before launch.
- **To fill the Urdu gaps:** HadithAPI.com (backup) has Urdu, but it publishes no terms; ask before using it.
- **Storage:** about 80 MB, generated by `scripts/import-hadith.mjs` before each build and gitignored. Candidate to move into Supabase with search.

**Note:** the Arabic hadith text itself is classical and not copyrighted. The risk sits in modern **translations**. That is fine while the project is non-commercial. Before any commercial launch, confirm the translation rights (see the PLAN risks).

---

## 4. Daily tools

### 4.1 Prayer times: adhan-js (recommended)
- **URL:** https://github.com/batoulapps/adhan-js · **Licence:** MIT · commercial use allowed · no key.
- Computes all five prayer times and sunrise in the browser from latitude/longitude, with selectable methods (Karachi/Hanafi, MWL, Umm al-Qura, ISNA, Egyptian…) and Hanafi/Shafi Asr. It works offline and costs nothing per request.
- **Backup:** AlAdhan API (https://aladhan.com/prayer-times-api). Free and needs no account (per its credits-and-terms page), but **no licence, commercial terms or rate limits are published**. The /terms URL returns 404.
- **In use (27 Nov 2026):** `adhan@4.4.6` (pinned), in `src/lib/prayer.ts`. Everything runs in the browser, and the visitor's location is never sent to us.
  - **Default method by country:** Karachi + Hanafi Asr for PK, IN, BD and AF; Umm al-Qura for SA; Moonsighting Committee for the US, CA, GB and IE (adhan's own recommendation); Muslim World League elsewhere. The full map is in `prayer.ts`. Visitors can change the method and the Asr school.
  - **High latitudes:** adhan's recommended rule is applied automatically.
  - **Not done yet:** Umm al-Qura's +30 min Isha in Ramadan, and per-prayer minute adjustments to match a local mosque.
  - The page credits adhan (MIT) and tells visitors their local mosque may differ by a few minutes.

### 4.1a City list for prayer times and Qibla: GeoNames
- **URL:** https://www.geonames.org · `cities15000.zip` (every city with 15,000+ people) and `admin1CodesASCII.txt` from https://download.geonames.org/export/dump/
- **Licence:** CC BY 4.0 (per the GeoNames download page). Commercial use is allowed with attribution.
- **Key / rate limit:** none (file download). We don't call the GeoNames web services.
- **Mode:** self-host. `npm run data:cities` (`scripts/import-cities.mjs`) writes `public/prayer/cities.json`, which is committed: 34,248 cities, 1.8 MB, about 0.8 MB gzipped. The browser loads it only on the first search or "Use my location".
- **Changes we make:** fields reduced to name, country, region, coordinates (rounded to 4 decimals), timezone, and up to 4 Arabic-script alternate names (Urdu spellings first, used only for matching). We don't show the alternate names because their language isn't labelled.
- **Attribution:** "City list © GeoNames, CC BY 4.0" with a link, on both prayer pages.
- **Why not a geocoding API:** Nominatim's policy forbids search-as-you-type, and a bundled list keeps the visitor's searches on their device.

### 4.2 Qibla: adhan-js `Qibla(coordinates)` (recommended)
- Returns the bearing in degrees from true North to the Kaaba. It is pure maths (great-circle bearing), so no API is needed.
- **Compass:** the browser `DeviceOrientationEvent` (iOS requires a permission tap; some Android browsers give no absolute heading).
- **Map fallback:** Leaflet (BSD-2) + OpenStreetMap tiles.
  - The OSM tile policy requires *"© OpenStreetMap contributors"* attribution and a custom User-Agent.
  - It forbids bulk/offline download: *"Offline use is not permitted on tile.openstreetmap.org."*
  - It warns *"Commercial services … should be especially aware that access may be withdrawn"*. If we go commercial, switch to a paid or free-tier tile provider.
- **In use (27 Nov 2026):** `leaflet@1.9.4` (pinned), with tiles from `tile.openstreetmap.org`.
  - The map loads only when the visitor taps "Show map". Next to that button, they're told that OpenStreetMap's servers see the area being viewed.
  - The attribution control is always visible. The browser sends a Referer, which the policy accepts for websites. The service worker must **not** cache tiles when we add the PWA.
  - The compass uses `deviceorientationabsolute` (Android Chrome) or `webkitCompassHeading` (iOS, after a permission tap). Without either, the dial is drawn with north at the top, beside the angle in degrees.
- **Desktop and no-compass help (27 Nov 2026):**
  - **Sun guide:** the sun's position comes from standard low-precision solar formulas in `prayer.ts` (no data, no licence needed; checked to within 1°). The two yearly "sun over the Kaaba" moments (27–28 May at 12:18 and 15–16 July at 12:27 Makkah time) are well-known astronomical facts.
  - **QR code** to open the page on a phone: `qrcode@1.5.4` (MIT, pinned), generated in the browser.

### 4.3 Hijri calendar: built-in browser `Intl` (recommended)
- `new Intl.DateTimeFormat('ur-PK-u-ca-islamic-umalqura')` gives Umm al-Qura dates with no data or licence. We add a user "±1 day" setting, because moon sighting in Pakistan often differs from Umm al-Qura.
- **Backup:** AlAdhan Hijri endpoints (same terms caveat as 4.1).
- **In use (27 Nov 2026):** on the Prayer times page, with a −2…+2 day setting (wider than the ±1 planned, since some countries differ by two days).

### 4.4 Duas and Azkar
- **No verified openly licensed dataset with Arabic + English + Urdu exists.**
  - hisnmuslim.com returned 403.
  - nawafalqari/azkar-api has no licence and sources its text from islambook.com.
  - rn0x/Adhkar-json is Arabic-only and archived. Its README states, informally, that the files have no licence and may be used freely.
- **Recommendation:** build our own dataset.
  - The **Arabic text** of each dua is Quran or hadith wording, so it carries no copyright.
  - Each entry cites its source (e.g. Bukhari 6306), checked against our hadith dataset.
  - **English and Urdu meanings are written by us** and marked for scholar review.
  - Start with about 60 core azkar: morning/evening, after salah, sleep, travel, eating.
- **Backup:** rn0x/Adhkar-json for the Arabic only.
- **As built (13 Dec 2026):** `/duas`, 79 entries in 9 categories, defined in `src/lib/duas.ts`. No new dependency or dataset.
  - **Arabic:** never typed in by hand. Each entry names its source (a hadith in `src/data/hadith`, or Quran verses) and the phrases where the dua starts and ends; `src/lib/arabic-span.ts` quotes those exact words, with the edition's own diacritics, when the page is built. Where a narrator's comment interrupts the words, the entry joins the pieces around it (Muslim 6908, Abu Dawud 5074).
  - **Narrations:** Bukhari and Muslim are used as they are. From the Sunan, only hadith graded Sahih or Hasan by al-Albani in our data; every grader's verdict is shown. Left out: "Hasbiyallah… seven times" (Abu Dawud 5081, graded Mawdu' by al-Albani). Bukhari 834 has a corrupted character in our copy, so Zalamtu nafsi is quoted from Bukhari 6326.
  - **Quran duas** are quoted from the Uthmani text with verse numbers; where the time or number of repetitions comes from a hadith (the three Quls, Ayat al-Kursi, the dua of Yunus, Rabbana atina), that hadith is linked as well.
  - **Titles, notes and English/Urdu meanings:** written by us, marked for scholar review on the page. The Arabic page shows no meaning.
  - **Checks:** `node scripts/check-duas.mjs` re-checks every source, phrase and grading (`--print` prints all the Arabic for proofreading). A missing phrase also fails the build.
  - **Not yet:** transliteration, audio, and favourites synced to the account.

### 4.5 99 Names of Allah
- AlAdhan `GET https://api.aladhan.com/v1/asmaAlHusna` returns all 99 (Arabic, transliteration, English meaning). It contains spelling errors ("Maginificent", "Inhertior", "Soverign"), and no licence is stated.
- **Recommendation:** our own JSON file. The names themselves are not copyrightable. Write our own English and Urdu meanings (scholar-reviewed), and use AlAdhan only to cross-check.
- **As built (26 Nov 2026):** `src/lib/names.ts`. No new dependency or dataset.
  - **Arabic and order:** copied from Jami' at-Tirmidhi 3507 in our hadith data. That edition counts "Allah" as the first name, then 98 more (al-Rahman … al-Sabur); it has no al-Ahad.
  - **Grading:** the list's chain is graded Da'if in our data (al-Albani, Ahmad Shakir, Zubair Ali Zai). The Junagarhi footnote on Quran 7:180 (our QuranEnc data) also says the lists are weak and *mudraj* (a narrator's addition). The page says so. The virtue ("99 names … enters Paradise") is cited from Sahih al-Bukhari 7392.
  - **References:** 91 names link to a Quran verse and 3 to a Bukhari hadith (6317 for al-Muqaddim/al-Mu'akhkhir, 6099 for al-Sabur); 5 have none (al-Khafid, al-Wajid, al-Majid, al-Mani', al-Rashid). Some verses use the name itself, others the action it describes. `node scripts/check-names.mjs` re-checks the Arabic against Tirmidhi 3507 and every reference against our Quran and hadith text.
  - **Transliterations and English/Urdu meanings:** written by us, marked for scholar review. The Arabic page shows no meaning.
- **Audio (player built 13 Dec 2026; computer-voice placeholder since 15 Dec 2026):** the client wants one continuous recitation of all 99, playing straight through with each name highlighted, and each name playable on its own.
  - **In use now (placeholder, not a qari):** `public/audio/names/asma-ul-husna-tts.mp3` (2 min 50 s, 64 kbps mono, 1.36 MB).
    - Source: https://github.com/yasinULLAH/islamic-audio-library, folder `audio/asma-ul-husna/`. **Licence: CC0 1.0** (LICENSE file and `catalog.json`); no attribution required, credited here anyway.
    - Made by that project with Microsoft Edge text-to-speech (`edge-tts`, voice `ar-SA-HamedNeural`); its README warns of possible mispronunciations. Microsoft's own terms for that voice's output are not stated by the project.
    - Matched to our list by Arabic text: 98 of our 99 names; its al-Ahad (`067-al-ahad.mp3`) is not used.
    - It has no clip for "Allah" (our name 1), so we made one with the same tool and voice: `edge-tts` 7.4.2 (PyPI, LGPL-3.0/MIT), `--voice ar-SA-HamedNeural --rate=-30% --text "اللَّهُ"`. The library uses -8%; at that rate the single word came out at 0.33 s, quicker than any other name, so we slowed it. edge-tts uses Microsoft Edge's online read-aloud service; Microsoft publishes no terms for reusing its output, the same open question as the library's clips.
    - We trimmed each clip's silence, joined them in our order with 1 s between names, and wrote each name's start/end into `src/lib/names-audio.ts`. The page doesn't show a credit line (removed at the client's request, 15 Dec 2026); the reciter text stays in `names-audio.ts`.
    - **Before launch:** have someone check the pronunciation of every name, or replace it with a human recitation (options below).
  - **Checked and rejected (15 Dec 2026):**
    - Wikimedia Commons `File:Asma_Ul_Husna.ogg` (marked CC0): it is the same file as one in archive.org item `TeriShaanJallahJallaluhu`. That item collects about 100 nasheeds by other artists under one uploader's CC0 label, and archive.org has made its files private. The file's tags name "Sipa_Sihaba_Of_Pakistan" as the artist. Do not use it.
    - archive.org "Asmaul Husna" collections by JpnMuslim (CC BY-ND / CC BY-NC-SA labels): commercial singers' tracks re-uploaded. Not usable.
    - GitHub repos with "MIT" and audio (`Suleeyman/api-esmaul-husna`, `MohammedAbidNafi/99-Names-of-Allah`): no source given for the recordings; the licence covers the code. `AhmedSobhy28/Asma-Allah-Husna-Interactive` excludes its recording from its licence. `alfirdows/99-names-of-Allah` is synthetic and has no licence file.
  - No openly licensed human recording found (searched 13 and 15 Dec 2026): the Matheson Trust and Salman Spiritual offer downloads but state no licence; well-known recordings in apps and on video sites belong to their reciters or publishers.
  - Options for the client: a recording they like, with the reciter's or publisher's written permission; a reciter commissioned to record our list; or the browser's text-to-speech (not recommended for the Names of Allah).
  - To add it: the file goes in `public/audio/names/`, and the reciter and start/end time of each name (in our Tirmidhi 3507 order) go in `src/lib/names-audio.ts`; `node scripts/check-names.mjs` checks the timings. Record the recording and its permission here.

### 4.6 Zakat calculator
- Pure formula (2.5% of zakatable wealth above nisab).
- Nisab needs current gold and silver prices. In v1 an admin enters the PKR price per tola (and the user can override it). This avoids a paid metals-price API.
- **As built (14 Dec 2026):** `/tools/zakat`, worked out in the browser (`src/lib/zakat.ts`); what the visitor types is saved only in their browser.
  - **Reference:** how TCF's calculator works (fields and nisab rule only; no text or design copied): https://www.tcf.org.pk/zakat-calculator/
  - **Rules (Hanafi, as common in Pakistan):** 2.5% of zakatable wealth minus debts due now, when it reaches the nisab. Nisab 7.5 tola (87.48 g) gold or 52.5 tola (612.36 g) silver; the gold nisab only when gold is the only zakatable asset, otherwise silver. Gold (jewellery included) counts by its full weight at the 24k price: in the Hanafi view, gold that makes up most of a piece is treated as all gold. Simpler for visitors, and never gives less than is due. 1 tola = 11.6638 g. Hawl, and what isn't counted (home, car, household goods), are explained on the page.
  - **Fields:** gold and silver weight, in tola or grams; cash and bank, savings set aside (incl. committee/BC), foreign currency, money lent, investments; stock for sale, property bought to resell; debts and credit purchases, this year's loan instalments, wages, bills/rent/taxes.
  - **Prices:** fetched automatically, with their date, by `/api/metal-prices` from fawazahmed0/exchange-api (CC0, no key, updated daily: XAU and XAG in PKR per troy ounce, converted to tola and gram). Cached for an hour and shared by all visitors. This is the international market rate; on 14 Dec 2026 it was about 10% below the local rate TCF showed (gold Rs 33,134/g vs Rs 36,585/g), so the page says local rates are often higher and visitors can type their jeweller's rate. If the source is down, visitors type the price.
  - **Needs scholar review:** the rules, the nisab choice and the field descriptions.

---

## 5. Fonts (all free)
| Font | Use | Licence |
|---|---|---|
| Quran Foundation page fonts (QCF) | Mushaf page view | Developer Terms, bundling allowed with credit |
| Amiri Quran / Scheherazade New (Google Fonts) | Arabic verse text | SIL Open Font License |
| Noto Nastaliq Urdu (Google Fonts) | Urdu UI and translations | SIL Open Font License |
| Inter / Noto Sans (Google Fonts) | English UI | SIL Open Font License |

(The licences in section 5 are the standard Google Fonts licences. Re-confirm each font's licence on fonts.google.com when we add it.)

---

## 5a. User accounts
- **Supabase Auth** (client's own project, free plan): email + password and Google sign-in. Users' emails and names are stored there; nothing is sent to us.
- **Libraries (in use 30 Nov 2026):** `@supabase/supabase-js@2.119.2` and `@supabase/ssr@0.12.7`, both MIT, pinned.
- **Google sign-in:** an OAuth client in the client's Google Cloud project, basic scopes only (name, email, photo), so no Google review is needed. Adding the logo to Google's consent screen needs a privacy policy page and Google verification.
- **Limits to know:** Supabase's built-in email only delivers to the project's team members, at a few emails an hour. Real sign-up and reset emails need our own sender (Resend, planned).

---

## 6. Attribution page (required)
The site must have a "Sources & Credits" page listing:
- Tanzil (with link)
- Quran Foundation ("Quran data provided by Quran Foundation")
- QuranEnc (each translation with its version number)
- each reciter by name
- the hadith dataset and the translator of each book
- adhan-js
- © OpenStreetMap contributors
- every font

## 7. Open licence questions (to ask before any commercial launch)
1. QuranEnc: is commercial use allowed? (email them)
2. Tarteel / QUL: what licence applies to the downloads?
3. Hadith English/Urdu translations: who holds the rights (e.g. Darussalam)?
4. EveryAyah: are there any terms of use? (This covers the Arabic recitations and the English and Urdu translation recordings.) (Shamshad Ali Khan reads Jalandhry: see §2.)
5. Sunnah.com API: what are the key terms (the page blocked automated reading)?
