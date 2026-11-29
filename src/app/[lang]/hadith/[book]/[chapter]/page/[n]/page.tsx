import type { Metadata } from "next";
import { Suspense } from "react";
import { ChapterReader, ChapterSkeleton, chapterMetadata } from "@/components/hadith/chapter-reader";
import { allChapters, sectionPages } from "@/lib/hadith";

/**
 * Pages 2+ of long chapters are rendered on their first visit and then cached (see the chapter page).
 * Cache Components needs at least one entry, so only page 2 of the first long chapter is prerendered.
 */
export async function generateStaticParams() {
  const first = allChapters().find(({ book, section }) => sectionPages(book, section.id).length > 1);
  return first ? [{ book: first.book, chapter: String(first.section.id), n: "2" }] : [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/hadith/[book]/[chapter]/page/[n]">): Promise<Metadata> {
  const { book, chapter, n } = await params;
  return chapterMetadata(book, chapter, n);
}

export default function HadithChapterPageN({ params }: PageProps<"/[lang]/hadith/[book]/[chapter]/page/[n]">) {
  return (
    <Suspense fallback={<ChapterSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/[lang]/hadith/[book]/[chapter]/page/[n]">, "params">) {
  const { book, chapter, n } = await params;
  return <ChapterReader bookParam={book} chapterParam={chapter} pageParam={n} />;
}
