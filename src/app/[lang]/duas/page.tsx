import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { CopyButton } from "@/components/tools/copy-button";
import { DuaSearch } from "@/components/tools/dua-search";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { duaArabic } from "@/lib/arabic-span";
import { duaCategories, duas, type Dua } from "@/lib/duas";
import { fill, formatNumber } from "@/lib/format";
import { bookName, getHadith, gradeTone, hadithHref, type HadithRef } from "@/lib/hadith";
import { getSurahVerses } from "@/lib/quran";
import { looseArabic } from "@/lib/text-match";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.duas.title, description: dict.duas.subtitle };
}

/** Arabic quoted from our data at build time (see lib/duas.ts); a missing phrase fails the build. */
const arabicOf = (d: Dua) =>
  duaArabic(d, {
    hadithArabic: (ref) => getHadith(ref)?.ar,
    verses: (surah) => getSurahVerses(surah).map((v) => v.ar),
  });

/** What the search box matches for one dua: English text, and Arabic-script text (Arabic and Urdu). */
function searchText(d: Dua, arabic: string, category: string, locale: string) {
  const latin = [d.title.en, d.meaning.en, d.note?.en, d.id.replace(/-/g, " "), locale === "en" ? category : ""]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const arabicScript = [arabic, d.title.ar, d.title.ur, d.meaning.ur, d.note?.ar, d.note?.ur, locale === "en" ? "" : category]
    .filter(Boolean)
    .join(" ");
  return { latin, arabic: looseArabic(arabicScript) };
}

export default async function DuasPage() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const t = dict.duas;
  const lang = locale as "en" | "ur" | "ar";
  const num = (n: number) => formatNumber(locale, n);
  const hadithLabel = (ref: HadithRef) => fill(t.hadithRef, { book: bookName(ref.book, locale), n: num(ref.n) });
  /** "When and how often: {ref}" around the hadith link. */
  const [practiceBefore, practiceAfter = ""] = t.practice.split("{ref}");

  return (
    <div className="ambient flex-1 overflow-x-clip">
      <PageHero eyebrow="الأدعية والأذكار" title={t.title} subtitle={t.subtitle} />

      <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
        <DuaSearch
          locale={locale}
          labels={{ search: t.search, placeholder: t.searchPlaceholder, results: t.searchResults, noResults: t.searchNone }}
        />

        <nav aria-label={t.categoriesLabel}>
          <ul className="flex flex-wrap justify-center gap-2">
            {duaCategories.map((c) => (
              <li key={c}>
                <a href={`#${c}`} className="chip">
                  {t.categories[c]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <aside className="mt-6 rounded-2xl bg-brand-500/10 p-4 text-sm leading-relaxed text-muted">
          <h2 className="font-bold text-ink">{t.aboutTitle}</h2>
          <p className="mt-1">{t.about}</p>
          <p className="mt-2 font-semibold text-ink">{t.review}</p>
        </aside>

        {duaCategories.map((c) => (
          <section key={c} id={c} data-dua-section aria-labelledby={`${c}-title`} className="scroll-mt-24 pt-12">
            <h2 id={`${c}-title`} className="font-heading text-3xl font-bold text-ink">
              {t.categories[c]}
            </h2>

            <ol className="mt-4 space-y-4">
              {duas
                .filter((d) => d.category === c)
                .map((d) => {
                  const arabic = arabicOf(d);
                  const title = d.title[lang];
                  const meaning = lang === "ar" ? undefined : d.meaning[lang];
                  const src = d.source;
                  const isQuran = "quran" in src;
                  const ref = isQuran
                    ? {
                        label: fill(t.quranRef, {
                          ref: `${num(src.quran.surah)}:${num(src.quran.from)}${src.quran.to ? `–${num(src.quran.to)}` : ""}`,
                        }),
                        href: `/${locale}/quran/${src.quran.surah}#v-${src.quran.from}`,
                        grades: [] as [string, string][],
                      }
                    : { label: hadithLabel(src.hadith), href: hadithHref(locale, src.hadith), grades: getHadith(src.hadith)?.g ?? [] };
                  const copyText = [arabic, meaning, ref.label].filter(Boolean).join("\n\n");
                  const search = searchText(d, arabic, t.categories[c], locale);

                  return (
                    <li
                      key={d.id}
                      id={d.id}
                      data-dua
                      data-latin={search.latin}
                      data-arabic={search.arabic}
                      className="glass scroll-mt-24 rounded-3xl p-5 sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-bold leading-snug text-ink">{title}</h3>
                        {d.count && (
                          <span className="shrink-0 rounded-full bg-brand-500/10 px-3 py-1 text-xs font-bold whitespace-nowrap text-accent">
                            {fill(t.times, { n: num(d.count) })}
                          </span>
                        )}
                      </div>

                      <p
                        lang="ar"
                        dir="rtl"
                        className={`mt-4 text-ink ${isQuran ? "font-quran text-2xl leading-[2.3]" : "hadith-ar"}`}
                      >
                        {arabic}
                      </p>

                      {meaning && (
                        <p lang={locale} className={`mt-3 leading-relaxed text-muted ${locale === "ur" ? "font-urdu text-lg leading-[2.2]" : ""}`}>
                          {meaning}
                        </p>
                      )}

                      {d.note && <p className="mt-3 border-s-2 border-gold-500 ps-3 text-sm leading-relaxed text-ink">{d.note[lang]}</p>}

                      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                        <Link
                          href={ref.href}
                          className="inline-flex min-h-11 items-center rounded-full px-1 font-semibold text-accent underline-offset-4 hover:underline"
                        >
                          {ref.label}
                        </Link>
                        {ref.grades.length > 0 && (
                          <ul className="flex flex-wrap gap-1.5">
                            {ref.grades.map(([scholar, grade]) => (
                              <li key={scholar} lang="en" dir="ltr" className="grade" data-tone={gradeTone(grade)}>
                                <span className="text-muted">{scholar}:</span> <strong>{grade}</strong>
                              </li>
                            ))}
                          </ul>
                        )}
                        <span className="ms-auto">
                          <CopyButton
                            text={copyText}
                            labels={{ copy: t.copy, copied: t.copied, failed: t.copyFailed, label: fill(t.copyLabel, { title }) }}
                          />
                        </span>
                      </div>

                      {d.practice && (
                        <p className="mt-1 text-sm text-muted">
                          {practiceBefore}
                          <Link href={hadithHref(locale, d.practice)} className="font-semibold text-accent underline-offset-4 hover:underline">
                            {hadithLabel(d.practice)}
                          </Link>
                          {practiceAfter}
                        </p>
                      )}
                    </li>
                  );
                })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
