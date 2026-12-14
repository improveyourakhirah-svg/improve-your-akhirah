import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { ZakatCalculator } from "@/components/tools/zakat-calculator";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.zakat.title, description: dict.zakat.subtitle };
}

export default async function ZakatPage() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const z = dict.zakat;

  return (
    <div className="ambient flex-1 overflow-x-clip">
      <PageHero eyebrow="الزكاة" title={z.title} subtitle={z.subtitle}>
        <Link
          href={`/${locale}/tools`}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-cream-100/80 transition-colors hover:text-gold-300"
        >
          <ArrowIcon className="size-4 -scale-x-100 rtl:scale-x-100" />
          {dict.tools.title}
        </Link>
      </PageHero>
      <div className="px-4 pt-4 pb-16">
        {/* Everything is worked out in the browser; what is typed stays on the device. */}
        <ZakatCalculator locale={locale} labels={z} />
      </div>
    </div>
  );
}
