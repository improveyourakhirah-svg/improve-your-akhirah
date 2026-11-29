import type { Metadata } from "next";
import { Suspense } from "react";
import { ChapterReader, ChapterSkeleton, chapterMetadata } from "@/components/hadith/chapter-reader";
import { allChapters } from "@/lib/hadith";

/**
 * Only the first chapter of each book is prerendered. Prerendering all 335 chapters in 3 languages made the
 * build about 2.5 GB, because each page's text is stored twice (HTML + RSC payload). Every other chapter is
 * rendered on its first visit and then served from the cache. Cache Components needs at least one entry here.
 */
export async function generateStaticParams() {
  const seen = new Set<string>();
  return allChapters()
    .filter(({ book }) => !seen.has(book) && seen.add(book))
    .map(({ book, section }) => ({ book, chapter: String(section.id) }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/hadith/[book]/[chapter]">): Promise<Metadata> {
  const { book, chapter } = await params;
  return chapterMetadata(book, chapter);
}

/** Book and chapter are URL data, so they are read inside <Suspense> (instant navigation). */
export default function HadithChapterPage({ params }: PageProps<"/[lang]/hadith/[book]/[chapter]">) {
  return (
    <Suspense fallback={<ChapterSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/[lang]/hadith/[book]/[chapter]">, "params">) {
  const { book, chapter } = await params;
  return <ChapterReader bookParam={book} chapterParam={chapter} />;
}
