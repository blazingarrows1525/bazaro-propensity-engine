"use client";

import { Check, X } from "lucide-react";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { Definition } from "@/components/ui/definition";
import { useSeen } from "@/components/ui/use-seen";
import { cn } from "@/lib/utils";

export type Goal = {
  label: string;
  definition: ReactNode;
  /** the value as shown, and where it is between nothing and the end of the bar (0 to 1) */
  value: string;
  share: number;
  /** what the brief asks for: its place on the bar, in words, and whether it is met */
  goal?: { share: number; text: string; met: boolean };
  /** what the end of the bar is */
  end?: string;
  note?: ReactNode;
};

/** Measures as bars against the goals of the brief, instead of a row of numbers. Hatched where the data is simulated. */
export function Goals({ goals, tone, compact = false }: { goals: readonly Goal[]; tone: "a" | "b"; /** for a narrow panel */ compact?: boolean }) {
  const ref = useRef<HTMLDListElement>(null);
  const seen = useSeen(ref);
  return (
    <dl ref={ref} className={cn("grid gap-x-10", compact ? "gap-y-4" : "gap-y-7", !compact && "md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]")}>
      {goals.map((g, i) => (
        <div key={g.label} data-goal className={cn("min-w-0", compact && "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4")}>
          <dt data-metric-label className="flex items-center font-semibold leading-snug">
            {g.label}
            <span className="ml-0.5"><Definition term={g.label}>{g.definition}</Definition></span>
          </dt>
          <dd data-metric-value className={cn("font-extrabold leading-none tracking-[-0.035em] [font-stretch:120%]", compact ? "text-[1.9rem]" : "mt-1 text-[2.6rem] sm:text-[3.1rem]")}>{g.value}</dd>
          <dd className={compact ? "col-span-2 mt-1.5" : "mt-3"}>
            <span aria-hidden className="relative block h-5 rounded-md bg-surface-muted">
              <span
                className={cn("absolute inset-y-0 left-0 rounded-md transition-[width] duration-[900ms] ease-[var(--ease-spring-soft)]", tone === "b" ? "hatched" : "bg-target-a")}
                style={{ width: seen === "wait" ? "0%" : `${(Math.min(1, g.share) * 100).toFixed(2)}%`, transitionDelay: `${i * 110}ms` } as CSSProperties}
              />
              {g.goal ? <span className="absolute -inset-y-1.5 w-[5px] -translate-x-1/2 rounded-full border border-surface bg-foreground" style={{ left: `${(g.goal.share * 100).toFixed(2)}%` }} /> : null}
            </span>
            <span className="mt-2 flex flex-wrap items-center justify-between gap-x-4 text-[0.9375rem]">
              {g.goal ? (
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {g.goal.met ? <Check aria-hidden strokeWidth={3} className="size-4 text-success" /> : <X aria-hidden strokeWidth={3} className="size-4 text-danger" />}
                  goal {g.goal.text}, {g.goal.met ? "met" : "missed"}
                </span>
              ) : null}
              {g.end ? <span className="text-muted-foreground">{g.end}</span> : null}
            </span>
            {g.note ? <span className="mt-1 block text-[0.9375rem] text-muted-foreground">{g.note}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
