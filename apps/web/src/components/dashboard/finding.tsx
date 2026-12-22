"use client";

import { ChevronDown, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One question of a page: its answer as the headline, one large chart, and the rest folded away. The folded charts
 * are made when they are opened, so a change moves only what can be seen.
 */
export function Finding({ id, title, text, why, whyLabel = "What it means:", badge, controls, table, more, moreLabel, synthetic = false, room = false, children }: {
  id: string;
  /** the finding */
  title: string;
  text: ReactNode;
  /** what follows from it */
  why?: ReactNode;
  whyLabel?: string;
  /** REAL or SYNTHETIC */
  badge?: ReactNode;
  controls?: ReactNode;
  /** every value of the chart */
  table?: ReactNode;
  more?: ReactNode;
  moreLabel?: string;
  /** simulated data: a dashed edge */
  synthetic?: boolean;
  /** the headline leaves room for a filter that travels along above it */
  room?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("space-y-4", room ? "scroll-mt-26 sm:scroll-mt-14" : "max-sm:scroll-mt-8")}>
      <figure className={cn("panel flex min-w-0 flex-col gap-5 p-4 sm:p-7", synthetic && "edge-b")}>
        <figcaption className="space-y-2">
          <div className="flex flex-wrap-reverse items-end justify-between gap-x-5 gap-y-3">
            <h2 id={`${id}-title`} className={cn("min-w-0 grow basis-64 text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:text-[2.6rem]", room && "xl:max-w-[calc(100%-23.5rem)]")}>{title}</h2>
            {badge}
          </div>
          <div className="max-w-3xl text-pretty sm:text-lg">{text}</div>
        </figcaption>
        {controls ? <div className="flex flex-wrap items-end gap-x-8 gap-y-4">{controls}</div> : null}
        <div className="-mx-4 sm:mx-0">{children}</div>
        {why ? (
          <p className="max-w-3xl text-pretty">
            <strong>{whyLabel}</strong> {why}
          </p>
        ) : null}
        {table ? (
          <Fold icon={<Table2 aria-hidden className="size-4" />} label="The numbers">
            <div className="mt-3 max-h-96 overflow-y-auto">{table}</div>
          </Fold>
        ) : null}
      </figure>
      {more ? (
        <Fold label={moreLabel!} big>
          <div className="mt-4 grid gap-6 xl:grid-cols-2 [&>.wide]:xl:col-span-2">{more}</div>
        </Fold>
      ) : null}
    </section>
  );
}

/** Details behind a click. What is inside is made when it is opened, unless a reader without JavaScript needs it. */
export function Fold({ label, icon, big = false, always = false, children }: { label: string; icon?: ReactNode; big?: boolean; /** in the page from the start: text, and tables a search on the page should find */ always?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="group/fold min-w-0" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className={big ? "key key-plain min-h-13 w-fit max-w-full cursor-pointer px-5 text-left text-lg" : "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control bg-surface-sunken px-3.5 font-medium transition-colors duration-[var(--motion-fast)] hover:bg-surface-muted active:bg-border-subtle"}>
        {icon}
        {label}
        <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform duration-[var(--motion-fast)] group-open/fold:rotate-180 motion-reduce:transition-none" />
      </summary>
      {open || always ? children : null}
    </details>
  );
}
