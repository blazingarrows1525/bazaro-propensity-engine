import { STOPS } from "./stops";

const CONTROL =
  "min-h-[30px] cursor-pointer rounded-control border border-border-control bg-surface/90 px-3 text-xs font-medium text-foreground transition-[background-color,transform,color] duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:bg-surface-muted active:translate-y-px aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

/** Progress, Pause/Play and Reset for the 3D hero (WCAG 2.2.2: moving content can be paused). */
export function HeroControls({
  exploredCount,
  paused,
  onTogglePause,
  onReset,
}: {
  exploredCount: number;
  paused: boolean;
  onTogglePause(): void;
  onReset(): void;
}) {
  return (
    <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
      <span className="rounded-control bg-surface/80 px-2 py-1.5 text-xs text-muted-foreground">
        {exploredCount} of {STOPS.length} explored
      </span>
      {/* the label names the action (Pause or Play), so no aria-pressed: a paused hero must not read
          "Play, toggle button, pressed" (WAI-ARIA APG toggle buttons; Loop 9 review) */}
      <button type="button" className={CONTROL} onClick={onTogglePause}>
        {paused ? "Play" : "Pause"}
      </button>
      <button type="button" className={CONTROL} onClick={onReset}>
        Reset
      </button>
    </div>
  );
}
