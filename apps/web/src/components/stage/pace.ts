/**
 * Tells when frames have taken too long for about a second, so the scene can draw less. Counted in time, not in
 * frames: at 2.5 frames a second every frame is slow, and none of them is a hidden tab.
 */
export class Pace {
  private slow = 0;
  /** `gap`: milliseconds since the last frame. */
  tooSlow(gap: number) {
    if (gap > 1000) return false; // the tab was hidden or the scene asleep: not slow drawing
    this.slow = Math.max(0, this.slow + (gap > 27 ? gap : -0.6 * gap));
    if (this.slow < 1200) return false;
    this.slow = 0;
    return true;
  }
}
