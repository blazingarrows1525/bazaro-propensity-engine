import { CalendarRange } from "lucide-react";
import type { ReactNode } from "react";
import { Definition } from "@/components/ui/definition";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  badges,
  meta,
  tone,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  badges?: ReactNode;
  meta?: ReactNode;
  /** the target this page is about: solid blue edge for A, dashed plum for B (simulated) */
  tone?: "a" | "b";
}) {
  return (
    <header className={cn("space-y-3", tone && "pl-4 sm:pl-6", tone === "a" && "edge-a", tone === "b" && "edge-b")}>
      <p className="eyebrow text-muted-foreground">{eyebrow}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] sm:text-[2.75rem] sm:leading-[1.08]">{title}</h1>
        {badges}
      </div>
      {description ? <div className="prose-measure text-lg text-muted-foreground">{description}</div> : null}
      {meta ? <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-sm text-muted-foreground">{meta}</div> : null}
    </header>
  );
}

export function Period({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <CalendarRange aria-hidden className="mt-0.5 size-4 shrink-0 self-start" />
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
    // the ink rule marks where a section starts; the sidebar's "On this page" links land on it
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={cn("space-y-5 border-t border-foreground pt-4 max-sm:scroll-mt-10", className)}>
      <div className="space-y-1.5">
        <h2 id={id ? `${id}-title` : undefined} className="text-2xl font-semibold">
          {title}
        </h2>
        {description ? <div className="prose-measure text-sm text-muted-foreground">{description}</div> : null}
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
        "flex flex-col gap-1 border-l-2 pl-3",
        tone === "a" ? "border-target-a" : tone === "b" ? "border-dashed border-target-b" : "border-border-control",
      )}
    >
      <span data-metric-label className="text-sm text-muted-foreground">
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
      <p data-metric-value className={cn("font-display font-semibold tabular", size === "lg" ? "text-4xl" : "text-2xl")}>
        {flashKey === undefined ? (
          value
        ) : (
          <span key={flashKey} className="value-flash -mx-1 rounded-sm px-1">
            {value}
          </span>
        )}
      </p>
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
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
        "grid gap-x-6 gap-y-5",
        cols === 2 ? "grid-cols-[repeat(auto-fit,minmax(min(100%,max(7.5rem,calc(50%-1.5rem))),1fr))]" : cols === 3 ? "sm:grid-cols-3" : "grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))]",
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
        "rounded-card border border-border-subtle bg-surface p-5",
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
  return <div className={cn("prose-measure space-y-3 text-[0.975rem] leading-relaxed", className)}>{children}</div>;
}
