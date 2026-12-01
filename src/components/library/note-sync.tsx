"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, NoteIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fill } from "@/lib/format";
import { deleteNote, LibraryError, listNotes, NOTE_MAX, saveNote, type LibraryKind, type Note } from "@/lib/library";
import { authEnabled, getSupabase } from "@/lib/supabase/client";

export type NoteLabels = Dictionary["notes"];

/**
 * Private notes for a server-rendered reader (a surah, or a page of a hadith chapter).
 * The reader renders each item as `<li id="{idPrefix}{n}">` with a `<button data-note="{n}">` and an empty
 * `<div data-note-slot="{n}">`. This component opens a note editor from those buttons, shows each saved note
 * in its item's slot, and turns the button gold (data-has-note) when the item has a note.
 * Signed-out readers who tap a note button go to log in first.
 *
 * @param refPrefix e.g. '2:' (surah 2) or 'bukhari:3:' (Bukhari chapter 3); the item number is appended.
 * @param context   what the items belong to, shown under the editor's title, e.g. "Al-Baqarah".
 */
export function NoteSync({
  kind,
  refPrefix,
  idPrefix,
  locale,
  context,
  labels,
}: {
  kind: LibraryKind;
  refPrefix: string;
  idPrefix: "v-" | "h-";
  locale: string;
  context: string;
  labels: NoteLabels;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  /** Notes on this page by item number, and whose they are (so a signed-out reader sees none). */
  const [loaded, setLoaded] = useState<{ userId: string; notes: Map<string, Note> } | null>(null);
  /** The item whose note is open in the editor. */
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // Load this page's notes.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let stale = false;
    listNotes(kind, refPrefix)
      .then((rows) => !stale && setLoaded({ userId, notes: new Map(rows.map((r) => [r.ref.slice(refPrefix.length), r])) }))
      .catch(() => {}); // Buttons stay usable; the editor just starts empty.
    return () => {
      stale = true;
    };
  }, [userId, kind, refPrefix]);

  const notes = useMemo(() => (loaded && loaded.userId === userId ? loaded.notes : new Map<string, Note>()), [loaded, userId]);
  /** Changes this account's notes (after a save or delete). */
  const setNotes = (change: (m: Map<string, Note>) => Map<string, Note>) =>
    setLoaded((l) => (userId ? { userId, notes: change(l?.userId === userId ? l.notes : new Map()) } : l));

  // Gold note buttons on items that have a note.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-note]").forEach((b) => {
      b.dataset.hasNote = String(notes.has(b.dataset.note ?? ""));
    });
  }, [notes]);

  function open(n: string) {
    setEditing(n);
    setDraft(notes.get(n)?.body ?? "");
    setError("");
    setConfirmDelete(false);
    dialog.current?.showModal();
    // After React has filled in the text: focus it with the cursor at the end.
    requestAnimationFrame(() => {
      const t = textarea.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
    });
  }

  // Note buttons (one listener for the whole page).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const n = (e.target as Element).closest<HTMLElement>("[data-note]")?.dataset.note;
      if (!n || !authEnabled) return;
      if (!user) {
        const back = `${window.location.pathname}#${idPrefix}${n}`;
        router.push(`/${locale}/login?next=${encodeURIComponent(back)}`);
        return;
      }
      open(n);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
    // open() only reads state that is listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, notes, idPrefix, locale, router]);

  const close = () => dialog.current?.close();

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing || busy) return;
    const n = editing;
    const body = draft.trim();
    const existing = notes.get(n);
    if (!body) return existing ? remove(true) : close(); // Clearing the text and saving deletes the note.
    if (existing?.body === body) return close();
    setBusy(true);
    setError("");
    try {
      const path = `${window.location.pathname.slice(locale.length + 1)}#${idPrefix}${n}`;
      const note = await saveNote({ kind, ref: refPrefix + n, path }, body);
      setNotes((m) => new Map(m).set(n, note));
      close();
    } catch (err) {
      setError(err instanceof LibraryError && err.reason === "limit" ? labels.limit : labels.error);
    } finally {
      setBusy(false);
    }
  }

  /** Delete asks once more first (the button changes to "Tap again to delete"), unless `confirmed`. */
  async function remove(confirmed = false) {
    if (!editing || busy) return;
    if (!confirmed && !confirmDelete) return setConfirmDelete(true);
    const n = editing;
    setBusy(true);
    setError("");
    try {
      await deleteNote(kind, refPrefix + n);
      setNotes((m) => {
        const next = new Map(m);
        next.delete(n);
        return next;
      });
      close();
    } catch {
      setError(labels.error);
    } finally {
      setBusy(false);
    }
  }

  const label = kind === "quran" ? labels.noteVerse : labels.noteHadith;
  const title = editing ? fill(label, { n: nf.format(Number(editing)) }) : "";
  const existing = editing ? notes.get(editing) : undefined;

  return (
    <>
      {/* Each note under its verse or hadith. Notes only load in the browser, after the page is on screen. */}
      {[...notes].map(([n, note]) => {
        const slot = document.querySelector(`[data-note-slot="${CSS.escape(n)}"]`);
        if (!slot) return null;
        return createPortal(
          <div className="my-note">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs font-bold text-muted">
                  <NoteIcon className="size-3.5" />
                  {labels.myNote}
                </p>
                <p dir="auto" className="mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap text-ink">
                  {note.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => open(n)}
                aria-label={fill(labels.editNote, { place: fill(label, { n: nf.format(Number(n)) }) })}
                className="chip shrink-0"
              >
                {labels.edit}
              </button>
            </div>
          </div>,
          slot,
          n,
        );
      })}

      <dialog
        ref={dialog}
        aria-labelledby="note-title"
        className="note-dialog"
        onClose={() => {
          setEditing(null);
          setConfirmDelete(false);
        }}
      >
        <form onSubmit={save} className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 id="note-title" className="font-heading text-2xl font-bold text-ink">
                {title}
              </h2>
              <p className="truncate text-sm text-muted">{context}</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={labels.close}
              className="-me-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
            >
              <CloseIcon className="size-5" />
            </button>
          </div>

          <textarea
            ref={textarea}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setConfirmDelete(false);
            }}
            maxLength={NOTE_MAX}
            rows={6}
            dir="auto"
            aria-label={title}
            aria-describedby="note-private"
            placeholder={labels.placeholder}
            className="field-input"
          />
          <p className="-mt-2 flex justify-between gap-3 text-xs text-muted">
            <span id="note-private">{labels.private}</span>
            <span aria-hidden="true" className="shrink-0 tabular-nums">
              {nf.format(draft.length)} / {nf.format(NOTE_MAX)}
            </span>
          </p>

          {error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
            {existing && (
              <button
                type="button"
                onClick={() => remove()}
                disabled={busy}
                className="chip justify-center text-danger hover:text-danger"
              >
                {confirmDelete ? labels.confirmDelete : labels.delete}
              </button>
            )}
            <button type="button" onClick={close} className="chip justify-center sm:ms-auto">
              {labels.cancel}
            </button>
            <button type="submit" disabled={busy || (!draft.trim() && !existing)} aria-busy={busy} className="btn btn-teal disabled:opacity-50">
              {busy ? labels.saving : labels.save}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
