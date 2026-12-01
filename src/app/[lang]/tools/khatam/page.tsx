import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { KhatamTracker } from "@/components/tools/khatam-tracker";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { placeNames } from "@/lib/place-names";
import { getJuzList } from "@/lib/quran";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.khatam.title, description: dict.khatam.subtitle };
}

export default async function KhatamPage() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const k = dict.khatam;

  return (
    <div className="ambient flex-1 overflow-x-clip">
      <PageHero title={k.title} subtitle={k.subtitle}>
        <Link
          href={`/${locale}/tools`}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-cream-100/80 transition-colors hover:text-gold-300"
        >
          <ArrowIcon className="size-4 -scale-x-100 rtl:scale-x-100" />
          {dict.tools.title}
        </Link>
      </PageHero>
      <div className="px-4 pt-4 pb-16">
        {/* Progress is per account, so it is only known in the browser; the page itself stays prerendered. */}
        <KhatamTracker
          locale={locale}
          juzList={getJuzList()}
          surahNames={placeNames(locale).surahs}
          labels={k}
          juzLabel={dict.quran.juzNumber}
          juzStartsAt={dict.quran.juzStartsAt}
        />
      </div>
    </div>
  );
}
