/**
 * Decides which display frames to draw (E-05). The idle scene moves slowly, so drawing it at a 240 or
 * 300 Hz display's full rate only burns power. The next due time advances by whole intervals, so a
 * 144 Hz display still averages the cap instead of dropping to every third frame.
 */
export function createFrameCap(maxFps: number) {
  const step = 1000 / maxFps;
  let due = -Infinity;
  return (now: number): boolean => {
    // half a millisecond of tolerance: a 60 Hz display's frames jitter around the interval
    if (now < due - 0.5) return false;
    due = now - due > step ? now + step : due + step;
    return true;
  };
}
