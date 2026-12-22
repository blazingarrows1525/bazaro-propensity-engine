import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { ProductId } from "./cast";
import { NARROW, type Formation } from "./formations";

/**
 * The space a scene plays in. The server sends a photograph of the scene (our own render of our own models, public/
 * stage, made without any result in it), so something is there at once, without JavaScript, without WebGL and for
 * people who prefer less motion. When the live scene is ready the photograph gives way to a picture of the same set
 * with nothing in it, and the live groceries stand in their places. `alt` describes both.
 */
function Picture({ file, set = file, narrow, eager = false }: { file: string; /** the same place, empty */ set?: string; /** when the narrow layout's own pictures are used */ narrow?: string | undefined; eager?: boolean }) {
  return (
    <div className="stage-window" data-picture={set} style={{ "--set": `url(/stage/${set}-set.webp)`, "--set-narrow": narrow ? `url(/stage/${set}-narrow-set.webp)` : undefined } as CSSProperties}>
      <picture>
        {narrow ? <source media={narrow} srcSet={`/stage/${file}-narrow.webp`} /> : null}
        <img src={`/stage/${file}.webp`} alt="" draggable={false} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
      </picture>
    </div>
  );
}

export function StageSlot({ name, alt, className, eager = false }: { name: Formation; alt: string; className?: string; /** the opening picture: load it first */ eager?: boolean }) {
  return (
    <div data-stage-slot={name} role="img" aria-label={alt} className={cn("stage-slot", className)}>
      <Picture file={name} narrow={NARROW[name]} eager={eager} />
      {name === "stands" ? <Picture file="stands-simulated" /> : null}
    </div>
  );
}

/**
 * Three groceries on a small shelf in a page header, beside the title on wide screens and under it on narrow ones.
 * Decoration, so hidden from assistive technology. Target B's are hatched, like everything simulated.
 */
export function HeaderSlot({ cast, ghosts = false, className }: { cast: readonly ProductId[]; ghosts?: boolean; className?: string }) {
  return (
    <div aria-hidden data-stage-slot="trio" data-cast={cast.join(",")} data-ghosts={ghosts ? "" : undefined} className={cn("stage-slot aspect-[8/5]", className)}>
      <Picture file={`trio-${cast.join("-")}${ghosts ? "-ghosts" : ""}`} set="trio" />
    </div>
  );
}
