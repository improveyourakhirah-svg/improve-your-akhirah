import { cacheLife } from "next/cache";
import { qfGet } from "@/lib/quran-foundation";
import { reciters } from "@/lib/reciters";
import type { SurahTimings } from "@/lib/verse-timings";

type QfChapterAudio = {
  audio_file: {
    audio_url: string;
    timestamps: {
      verse_key: string;
      timestamp_from: number;
      timestamp_to: number;
      /** [word position (1-based), start ms, end ms]; occasionally shorter or out of order. */
      segments: number[][];
    }[];
  };
};

/**
 * Word-by-word timings for a reciter's surah recording, from Quran Foundation (docs/SOURCES.md §1.4 and §2).
 * Cached for a day and never kept longer than a week (their terms), shared by every visitor.
 */
async function getTimings(qfId: number, surah: number): Promise<SurahTimings | null> {
  "use cache";
  cacheLife("days"); // expires after 7 days: Quran Foundation's limit
  try {
    const { audio_file } = await qfGet<QfChapterAudio>(
      `/chapter_recitations/${qfId}/${surah}?segments=true`,
      "content.audio.read",
    );
    const list = audio_file.timestamps
      .map((t) => {
        // Ignore stray segments far outside the verse (they would make a verse look empty and get skipped).
        const words = t.segments
          .filter((s) => s.length >= 3 && s[1] >= t.timestamp_from - 1000 && s[2] <= t.timestamp_to + 1000)
          .map((s) => [s[0], Math.round(s[1]), Math.round(s[2])] as [number, number, number])
          .sort((a, b) => a[1] - b[1]);
        const count = words.reduce((max, w) => Math.max(max, w[0]), 0);
        // The verse starts where its first word does (the verse timestamps sometimes clip it).
        const start = Math.min(t.timestamp_from, words[0]?.[1] ?? Infinity);
        return { n: Number(t.verse_key.split(":")[1]), start, to: t.timestamp_to, count, words };
      })
      .sort((a, b) => a.n - b.n);
    const verses: SurahTimings["verses"] = {};
    list.forEach((v, i) => {
      // ...and ends where the next one starts, so playing straight through never repeats or skips a sound.
      const nextStart = list[i + 1]?.start;
      const end = nextStart !== undefined && nextStart > v.start + 300 ? Math.min(v.to, nextStart) : v.to;
      verses[v.n] = { start: v.start, end: Math.max(end, v.start + 300), count: v.count, words: v.words };
    });
    return { audio: audio_file.audio_url, verses };
  } catch (err) {
    console.error(err);
    return null;
  }
}

export async function GET(_req: Request, ctx: RouteContext<"/api/quran/timings/[reciter]/[surah]">) {
  const { reciter, surah } = await ctx.params;
  const qfId = reciters.find((r) => r.id === reciter)?.qfId;
  const n = Number(surah);
  if (!qfId || !Number.isInteger(n) || n < 1 || n > 114) return Response.json(null, { status: 404 });
  const timings = await getTimings(qfId, n);
  // null: no timings (the source can't be reached). The player then plays verse by verse without word highlighting.
  return Response.json(timings, timings ? { headers: { "Cache-Control": "public, max-age=3600" } } : undefined);
}
