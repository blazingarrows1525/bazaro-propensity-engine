import { STOPS } from "./stops";

/**
 * Names on the parts themselves: the current one, or all five while the instrument is open. Decorative
 * (the rail and the caption carry the same words): HeroVisual places them every frame by writing --x and
 * --y (canvas pixels) and data-side straight onto each element.
 */
export function PartTags({ active, open, home, register }: { active: number; open: boolean; home: boolean; register(i: number, el: HTMLElement | null): void }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
      {STOPS.map((s, i) => (
        <span
          key={s.id}
          ref={(el) => register(i, el)}
          data-part-tag={s.id}
          data-shown={open || (!home && i === active) ? "true" : undefined}
          className="group/tag absolute left-[var(--x,50%)] top-[var(--y,50%)] flex -translate-y-1/2 items-center opacity-0 transition-opacity duration-[var(--motion-base)] data-[side=left]:-translate-x-full data-[side=left]:flex-row-reverse data-[placed=true]:data-[shown=true]:opacity-100"
        >
          <span className="-ml-[3px] size-1.5 shrink-0 rounded-full bg-foreground group-data-[side=left]/tag:-mr-[3px] group-data-[side=left]/tag:ml-0" />
          <span className="h-px w-5 shrink-0 bg-foreground/60" />
          <span className="whitespace-nowrap rounded-control border border-border-subtle bg-surface/95 px-2 py-1 text-xs font-medium text-foreground shadow-[var(--elevation-1)]">
            <span className="font-display font-semibold">{i + 1}</span> {open ? s.part : s.label}
          </span>
        </span>
      ))}
    </div>
  );
}
