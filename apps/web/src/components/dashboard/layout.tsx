import { CalendarRange } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { ProductId } from "@/components/stage/cast";
import { HeaderSlot } from "@/components/stage/slot";
import { Definition } from "@/components/ui/definition";
import { cn } from "@/lib/utils";

const GROUNDS = { leaf: "bg-leaf on-dark text-white", sky: "bg-sky", mint: "bg-mint", salmon: "bg-salmon", lilac: "bg-lilac", rose: "bg-rose" } as const;

/**
 * Every workspace page opens as a market stall: a striped awning, the page's own colour, its question in big
 * type, and three groceries on the counter; on a wide screen they can be picked up and thrown. Target B's
 * are hatched, because everything about it is simulated.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  badges,
  meta,
  tone,
  ground = tone === "a" ? "sky" : tone === "b" ? "rose" : "leaf",
  cast = tone === "b" ? ["cereal", "juice", "ice-cream"] : ["milk", "cheese", "bread"],
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  badges?: ReactNode;
  meta?: ReactNode;
  /** the target this page is about: blue ground for A, dashed plum edge for B (simulated) */
  tone?: "a" | "b";
  ground?: keyof typeof GROUNDS;
  cast?: readonly ProductId[];
}) {
  return (
    <header
      data-tone={tone}
      className={cn("stall relative rounded-[1.75rem] px-5 pb-8 pt-16 sm:px-9 sm:pb-10", GROUNDS[ground], tone === "b" && "outline-3 -outline-offset-8 outline-dashed outline-target-b")}
    >
      <div className="stage-text max-w-3xl space-y-4 lg:pr-4 xl:max-w-[62%]">
        <p className="eyebrow">{eyebrow}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {/* one long word may break when the text is enlarged; at its normal size nothing under 12 letters is hyphenated */}
          <h1 className="min-w-0 hyphens-auto wrap-anywhere text-[2.35rem] font-extrabold leading-[0.98] tracking-[-0.03em] [hyphenate-limit-chars:12_5_5] sm:text-5xl xl:text-6xl">{title}</h1>
          {badges}
        </div>
        {description ? <div className="lead">{description}</div> : null}
        {meta ? <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-[0.9375rem]">{meta}</div> : null}
      </div>
      <HeaderSlot cast={cast} ghosts={tone === "b"} className="-mb-4 mt-3 h-40 sm:h-48 sm:max-w-96 xl:absolute! xl:bottom-2 xl:right-2 xl:top-14 xl:m-0 xl:h-auto xl:w-[36%] xl:max-w-none" />
    </header>
  );
}

export function Period({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <CalendarRange aria-hidden className="mt-1 size-4 shrink-0 self-start" />
      {children}
    </span>
  );
}

export function Section({
  id,
  title,
  description,
  children,
  className,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={cn("space-y-6 max-sm:scroll-mt-16", className)}>
      <div className="space-y-2">
        <h2 id={id ? `${id}-title` : undefined} className="text-[1.75rem] font-extrabold tracking-[-0.022em] sm:text-4xl">
          {title}
        </h2>
        {description ? <div className="prose-measure text-muted-foreground">{description}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function Metric({
  label,
  value,
  note,
  definition,
  tone = "neutral",
  size = "md",
  flashKey,
}: {
  label: string;
  value: string;
  /** when this changes, the value replays a brief highlight (planner feedback; none under reduced motion) */
  flashKey?: string | number;
  note?: ReactNode;
  definition?: ReactNode;
  tone?: "neutral" | "a" | "b";
  size?: "md" | "lg";
}) {
  // the last word and its ⓘ wrap together, so the button never sits alone on a line (V-30)
  const lastWord = label.lastIndexOf(" ") + 1;
  return (
    <div
      className={cn(
        "@container flex min-w-0 flex-col gap-1 border-l-4 pl-4",
        tone === "a" ? "border-target-a" : tone === "b" ? "border-dashed border-target-b" : "border-border-subtle",
      )}
    >
      <span data-metric-label className="font-medium leading-snug">
        {definition ? (
          <>
            {label.slice(0, lastWord)}
            <span className="whitespace-nowrap">
              {label.slice(lastWord)}
              <span className="ml-0.5 inline-block align-middle">
                <Definition term={label}>{definition}</Definition>
              </span>
            </span>
          </>
        ) : (
          label
        )}
      </span>
      {/* never wider than its own tile: a character of this cut is at most 0.68 em wide */}
      <p
        data-metric-value
        style={{ "--chars": value.length } as CSSProperties}
        className={cn(
          "whitespace-nowrap text-[length:min(var(--figure),calc(100cqi/(var(--chars)*0.68)))] font-extrabold leading-none tracking-[-0.035em] max-sm:[font-stretch:104%] sm:[font-stretch:125%]",
          size === "lg" ? "[--figure:2.3rem] sm:[--figure:3rem] xl:[--figure:3.5rem]" : "[--figure:1.9rem] sm:[--figure:2.1rem]",
        )}
      >
        {flashKey === undefined ? (
          value
        ) : (
          <span key={flashKey} className="value-flash -mx-1 rounded-md px-1">
            {value}
          </span>
        )}
      </p>
      {note ? <p className="text-[0.9375rem] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

/**
 * KPI grid. The default (4-up) packs as many columns as fit, each at least 9rem wide. Because the
 * minimum is in rem, enlarged text (WCAG 1.4.4) gives fewer, wider columns instead of numbers
 * spilling out of their cells.
 */
export function MetricGrid({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  return (
    <div
      className={cn(
        "grid gap-x-7 gap-y-7",
        cols === 2 ? "grid-cols-[repeat(auto-fit,minmax(min(100%,max(7.5rem,calc(50%-1.5rem))),1fr))]" : cols === 3 ? "grid-cols-[repeat(auto-fit,minmax(min(100%,max(10.5rem,calc(33%-1.75rem))),1fr))]" : "grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))]",
      )}
    >
      {children}
    </div>
  );
}

export function Panel({ children, className, tone }: { children: ReactNode; className?: string; tone?: "a" | "b" }) {
  return (
    <div
      className={cn(
        "panel p-5 sm:p-7",
        tone === "a" && "edge-a",
        tone === "b" && "edge-b",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("prose-measure space-y-3", className)}>{children}</div>;
}
