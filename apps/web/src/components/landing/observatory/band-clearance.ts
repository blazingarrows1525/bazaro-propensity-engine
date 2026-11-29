type Span = { top: number; bottom: number };

/**
 * How far to scroll the page so a focused control clears a band drawn over it (A-05): the evidence
 * strip scrolls over the pinned scene, and a control under it is inside the viewport, so the browser
 * does not scroll it into view when it takes focus. 0 when they do not overlap; otherwise the shorter
 * of scrolling down (the band moves up past the control) or up (it moves down past it), plus a margin.
 * Positions are viewport pixels.
 */
export function scrollToClear(control: Span, band: Span, margin = 12): number {
  if (control.top >= band.bottom || control.bottom <= band.top) return 0;
  const down = band.bottom - control.top + margin;
  const up = -(control.bottom - band.top + margin);
  return down <= -up ? down : up;
}
