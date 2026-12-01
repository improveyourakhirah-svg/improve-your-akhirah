import { getSupabase } from "@/lib/supabase/client";

/**
 * A signed-in reader's saved places, stored in Supabase (see supabase/migrations). Row-level security limits
 * every query to the user's own rows, so no user id is passed from here.
 *
 * ref:  'quran' → '2:255' (surah:verse) · 'hadith' → 'bukhari:3:45' (book:chapter:hadith number)
 * path: the page to open, without the language, e.g. '/quran/2#v-255', '/hadith/bukhari/3/page/2#h-45'
 */
export type LibraryKind = "quran" | "hadith";
export type Place = { kind: LibraryKind; ref: string; path: string };
export type Bookmark = Place & { created_at: string };
export type Progress = Place & { updated_at: string };

export class LibraryError extends Error {
  constructor(public reason: "limit" | "other") {
    super(reason);
  }
}

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new LibraryError("other");
  return supabase;
}

/** Bookmarks, newest first; optionally only those whose ref starts with `prefix` (e.g. one surah: '2:'). */
export async function listBookmarks(kind?: LibraryKind, prefix?: string): Promise<Bookmark[]> {
  let query = db().from("bookmarks").select("kind, ref, path, created_at").order("created_at", { ascending: false });
  if (kind) query = query.eq("kind", kind);
  if (prefix) query = query.like("ref", `${prefix.replace(/[\\%_]/g, "\\$&")}%`);
  const { data, error } = await query.limit(2000);
  if (error) throw new LibraryError("other");
  return data as Bookmark[];
}

export async function addBookmark(place: Place): Promise<void> {
  // Already saved (e.g. from another tab) counts as success.
  const { error } = await db().from("bookmarks").upsert(place, { onConflict: "user_id,kind,ref", ignoreDuplicates: true });
  if (error) throw new LibraryError(error.message.includes("bookmark limit") ? "limit" : "other");
}

export async function removeBookmark(kind: LibraryKind, ref: string): Promise<void> {
  const { error } = await db().from("bookmarks").delete().eq("kind", kind).eq("ref", ref);
  if (error) throw new LibraryError("other");
}

/** The last place read in the Quran and in the Hadith books. */
export async function listProgress(): Promise<Progress[]> {
  const { data, error } = await db().from("reading_progress").select("kind, ref, path, updated_at").order("updated_at", { ascending: false });
  if (error) throw new LibraryError("other");
  return data as Progress[];
}

export async function saveProgress(place: Place): Promise<void> {
  const { error } = await db()
    .from("reading_progress")
    .upsert({ ...place, updated_at: new Date().toISOString() }, { onConflict: "user_id,kind" });
  if (error) throw new LibraryError("other");
}

/* ---------------- Notes (one private note per verse or hadith) ---------------- */

export type Note = Place & { body: string; updated_at: string };

/** Longest note, in characters (the database checks the same limit). */
export const NOTE_MAX = 2000;

/** Notes, most recently edited first; optionally only those whose ref starts with `prefix`. */
export async function listNotes(kind?: LibraryKind, prefix?: string): Promise<Note[]> {
  let query = db().from("notes").select("kind, ref, path, body, updated_at").order("updated_at", { ascending: false });
  if (kind) query = query.eq("kind", kind);
  if (prefix) query = query.like("ref", `${prefix.replace(/[\\%_]/g, "\\$&")}%`);
  const { data, error } = await query.limit(2000);
  if (error) throw new LibraryError("other");
  return data as Note[];
}

/** Adds or replaces the note on a place. */
export async function saveNote(place: Place, body: string): Promise<Note> {
  const row = { ...place, body: body.trim(), updated_at: new Date().toISOString() };
  const { error } = await db().from("notes").upsert(row, { onConflict: "user_id,kind,ref" });
  if (error) throw new LibraryError(error.message.includes("note limit") ? "limit" : "other");
  return row;
}

export async function deleteNote(kind: LibraryKind, ref: string): Promise<void> {
  const { error } = await db().from("notes").delete().eq("kind", kind).eq("ref", ref);
  if (error) throw new LibraryError("other");
}

/* ---------------- Names for showing a place ---------------- */

/** Display names the server hands to client components (surahs by number, hadith books by slug). */
export type PlaceNames = { surahs: string[]; books: Record<string, string> };

/** e.g. "Al-Baqarah, verse 255" / "Sahih al-Bukhari, hadith 45", in the page language. */
export function placeLabel(
  place: Pick<Place, "kind" | "ref">,
  names: PlaceNames,
  labels: { quranPlace: string; hadithPlace: string },
  formatNumber: (n: number) => string,
): string {
  const parts = place.ref.split(":");
  if (place.kind === "quran") {
    const [surah, verse] = parts.map(Number);
    return labels.quranPlace.replace("{surah}", names.surahs[surah - 1] ?? String(surah)).replace("{verse}", formatNumber(verse));
  }
  const [book, , n] = parts;
  return labels.hadithPlace.replace("{book}", names.books[book] ?? book).replace("{n}", formatNumber(Number(n)));
}
