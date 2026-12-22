import { cn } from "@/lib/utils";
import type { ProductId } from "./cast";
import type { Formation } from "./formations";

/**
 * Three groceries in a page header: a live scene beside the title on wide screens, the still picture under it on
 * narrow ones. Decoration, so hidden from assistive technology. Target B's are hatched, like everything simulated.
 */
export function HeaderSlot({ cast, ghosts = false, className }: { cast: readonly ProductId[]; ghosts?: boolean; className?: string }) {
  return (
    <div aria-hidden data-stage-slot="trio" data-cast={cast.join(",")} data-ghosts={ghosts ? "" : undefined} className={cn("stage-slot", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, already optimised file */}
      <img src={`/stage/trio-${cast.join("-")}${ghosts ? "-ghosts" : ""}.webp`} alt="" draggable={false} loading="lazy" decoding="async" />
    </div>
  );
}

/**
 * The space a scene plays in. The server sends a still picture of the scene (our own render, public/stage,
 * made without any result in it), so something is there at once, without JavaScript, without WebGL and for
 * people who prefer less motion. The live scene takes its place when it is ready. `alt` describes both.
 */

/** Scenes whose layout on a narrow screen differs have a picture of that layout too. */
const NARROW: Partial<Record<Formation, string>> = { haul: "(max-width: 63.99rem)", belt: "(max-width: 39.99rem)", stands: "(max-width: 39.99rem)", finale: "(max-width: 39.99rem)" };

export function StageSlot({ name, alt, className, eager = false }: { name: Formation; alt: string; className?: string; /** the opening picture: load it first */ eager?: boolean }) {
  return (
    <div data-stage-slot={name} role="img" aria-label={alt} className={cn("stage-slot", className)}>
      <picture>
        {/* a tall phone has room for the same three columns as a desktop */}
        {name === "haul" ? <source media="(max-width: 39.99rem) and (min-height: 45.76rem)" srcSet="/stage/haul.webp" /> : null}
        {NARROW[name] ? <source media={NARROW[name]} srcSet={`/stage/${name}-phone.webp`} /> : null}
        <img src={`/stage/${name}.webp`} alt="" draggable={false} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
      </picture>
    </div>
  );
}
