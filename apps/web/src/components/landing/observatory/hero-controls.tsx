import { Layers, Pause, Play, RotateCcw } from "lucide-react";

const CONTROL =
  "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-border-control bg-surface/90 px-3 text-[0.8125rem] font-medium text-foreground transition-[background-color,translate,color] duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:bg-surface-muted active:translate-y-px active:bg-border-subtle motion-reduce:active:translate-y-0";

/** Takes the instrument apart and puts it back. The label names the action, so it carries no aria-pressed. */
export function OpenButton({ open, onToggle }: { open: boolean; onToggle(): void }) {
  return (
    <button type="button" className={CONTROL} onClick={onToggle}>
      <Layers aria-hidden className="size-4" />
      {open ? "Close the instrument" : "Open the instrument"}
    </button>
  );
}

/** Open, Pause/Play and Reset for the 3D hero (WCAG 2.2.2: moving content can be paused). */
export function HeroControls({
  open,
  paused,
  onToggleOpen,
  onTogglePause,
  onReset,
}: {
  open: boolean;
  paused: boolean;
  onToggleOpen(): void;
  onTogglePause(): void;
  onReset(): void;
}) {
  return (
    <>
      <OpenButton open={open} onToggle={onToggleOpen} />
      {/* the label names the action (Pause or Play), so no aria-pressed: a paused hero must not read
          "Play, toggle button, pressed" (WAI-ARIA APG toggle buttons; Loop 9 review) */}
      <button type="button" className={CONTROL} onClick={onTogglePause}>
        {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
        {paused ? "Play" : "Pause"}
      </button>
      <button type="button" className={CONTROL} onClick={onReset}>
        <RotateCcw aria-hidden className="size-3.5" />
        Reset
      </button>
    </>
  );
}
