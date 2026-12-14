/**
 * Splits a paragraph's text into one <span class="w"> per word, in place, so the word being read can be
 * highlighted. Done only when a translation is about to be read (not for every verse on the page, which
 * would make long surahs much heavier). Footnote markers are left alone. The text itself is unchanged.
 */
export function wrapWords(el: HTMLElement): HTMLElement[] {
  if (el.dataset.words !== "true") {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) =>
        node.parentElement?.closest(".fn-ref, .w") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const parts = (node.textContent ?? "").split(/(\s+)/);
      if (parts.every((p) => !p.trim())) continue;
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) frag.append(part);
        else {
          const span = document.createElement("span");
          span.className = "w";
          span.textContent = part;
          frag.append(span);
        }
      }
      node.replaceWith(frag);
    }
    el.dataset.words = "true";
  }
  return [...el.querySelectorAll<HTMLElement>(".w")];
}
