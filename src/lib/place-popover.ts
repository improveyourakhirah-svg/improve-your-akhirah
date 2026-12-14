/**
 * Places a fixed-position popover just below its anchor (above it if there's no room),
 * lined up with the anchor's inline end, and kept inside the viewport.
 */
export function placePopover(pop: HTMLElement, anchor: HTMLElement) {
  const r = anchor.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = pop;
  const margin = 8;
  const gap = 6;
  const rtl = getComputedStyle(anchor).direction === "rtl";
  const left = Math.min(Math.max(margin, rtl ? r.left : r.right - w), window.innerWidth - w - margin);
  const below = r.bottom + gap;
  const top = below + h <= window.innerHeight - margin ? below : Math.max(margin, r.top - gap - h);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}
