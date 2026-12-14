import { fill } from "@/lib/format";

/**
 * Renders a translation exactly as published, showing its footnote markers ("[12]") as superscripts.
 * The words are never changed (QuranEnc terms); only the marker styling differs.
 * With `footnoteLabel` (e.g. "Footnote {n}"), each marker is a button that opens its note
 * (see FootnotePopover); without it, markers are plain superscripts.
 */
export function TranslationText({ text, footnoteLabel }: { text: string; footnoteLabel?: string }) {
  const parts = text.split(/(\[\d+\])/);
  return (
    <>
      {parts.map((part, i) => {
        if (!/^\[\d+\]$/.test(part)) return part;
        const n = part.slice(1, -1);
        return footnoteLabel ? (
          <button key={i} type="button" data-fn={n} aria-haspopup="dialog" aria-label={fill(footnoteLabel, { n })} className="fn-ref">
            {n}
          </button>
        ) : (
          <sup key={i} className="fn-ref">
            {n}
          </sup>
        );
      })}
    </>
  );
}
