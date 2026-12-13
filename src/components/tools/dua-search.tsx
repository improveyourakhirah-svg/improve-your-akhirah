"use client";

import { useDeferredValue, useEffect, useId, useState } from "react";
import { SearchIcon } from "@/components/icons";
import { fill } from "@/lib/format";
import { asciiDigits, looseArabic } from "@/lib/text-match";

/**
 * Search box for the server-rendered Duas page. Each card is an element with `data-dua`, carrying its search
 * text in `data-latin` (lowercase English) and `data-arabic` (Arabic and Urdu, run through looseArabic);
 * each category is a `[data-dua-section]`. Typing hides the cards that don't match, and any category left empty.
 */
export function DuaSearch({
  locale,
  labels,
}: {
  locale: string;
  labels: { search: string; placeholder: string; results: string; noResults: string };
}) {
  const [query, setQuery] = useState("");
  const deferred = asciiDigits(useDeferredValue(query.trim()));
  const [shown, setShown] = useState<number | null>(null);
  const inputId = useId();

  useEffect(() => {
    const latin = deferred.toLowerCase();
    const arabic = looseArabic(deferred);
    const searching = Boolean(latin);
    let count = 0;
    document.querySelectorAll<HTMLElement>("[data-dua]").forEach((el) => {
      const match =
        !searching ||
        (el.dataset.latin ?? "").includes(latin) ||
        Boolean(arabic && (el.dataset.arabic ?? "").includes(arabic));
      el.hidden = !match;
      if (match) count++;
    });
    document.querySelectorAll<HTMLElement>("[data-dua-section]").forEach((s) => {
      s.hidden = searching && !s.querySelector("[data-dua]:not([hidden])");
    });
    // Updates the result line from what the page now shows (the cards live outside React).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown(searching ? count : null);
  }, [deferred]);

  return (
    <div className="mb-6">
      <div className="relative mx-auto max-w-xl">
        <label htmlFor={inputId} className="sr-only">
          {labels.search}
        </label>
        <SearchIcon className="pointer-events-none absolute inset-s-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={labels.placeholder}
          autoComplete="off"
          enterKeyHint="search"
          className="glass min-h-13 w-full rounded-full ps-12 pe-5 text-base text-ink placeholder:text-muted/80 focus:border-gold-500 focus:outline-none"
        />
      </div>
      <p role="status" className="mt-3 min-h-5 text-center text-sm text-muted">
        {shown === null ? "" : shown ? fill(labels.results, { n: new Intl.NumberFormat(locale).format(shown) }) : labels.noResults}
      </p>
    </div>
  );
}
