import { LibraryError } from "@/lib/library";
import { getSupabase } from "@/lib/supabase/client";

/**
 * The Khatam tracker: one reading of the whole Quran, ticked off juz by juz, stored in Supabase
 * (see supabase/migrations). Row-level security limits every query to the user's own rows.
 * A user has at most one Khatam in progress; finished ones are kept as history and can't be changed.
 */
export type Khatam = {
  id: string;
  started_at: string;
  completed_at: string | null;
  /** Juz read so far, each with when it was ticked. */
  juz: { juz: number; read_at: string }[];
};

export const JUZ_COUNT = 30;

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new LibraryError("other");
  return supabase;
}

/** All Khatams, newest first. Only the one in progress needs its juz, so finished ones come without. */
export async function listKhatams(): Promise<{ current: Khatam | null; finished: Khatam[] }> {
  const [open, done] = await Promise.all([
    db().from("khatams").select("id, started_at, completed_at, juz:khatam_juz(juz, read_at)").is("completed_at", null).maybeSingle(),
    db()
      .from("khatams")
      .select("id, started_at, completed_at")
      .not("completed_at", "is", null)
      .order("completed_at", { ascending: false })
      .limit(1000),
  ]);
  if (open.error || done.error) throw new LibraryError("other");
  return {
    current: (open.data as Khatam | null) ?? null,
    finished: (done.data ?? []).map((k) => ({ ...k, juz: [] }) as Khatam),
  };
}

export async function startKhatam(): Promise<Khatam> {
  const { data, error } = await db().from("khatams").insert({}).select("id, started_at, completed_at").single();
  if (error) throw new LibraryError(error.message.includes("khatam limit") ? "limit" : "other");
  return { ...(data as Omit<Khatam, "juz">), juz: [] };
}

/** Ticks or unticks one juz of the Khatam in progress. */
export async function setJuzRead(khatamId: string, juz: number, read: boolean): Promise<void> {
  const table = db().from("khatam_juz");
  const { error } = read
    ? await table.upsert({ khatam_id: khatamId, juz }, { onConflict: "khatam_id,juz", ignoreDuplicates: true })
    : await table.delete().eq("khatam_id", khatamId).eq("juz", juz);
  if (error) throw new LibraryError("other");
}

/** Marks the Khatam finished; the database refuses unless all 30 juz are ticked. */
export async function completeKhatam(khatamId: string): Promise<string> {
  const completed_at = new Date().toISOString();
  const { error } = await db().from("khatams").update({ completed_at }).eq("id", khatamId);
  if (error) throw new LibraryError("other");
  return completed_at;
}
