"use client";

import { ChevronDown, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";

/**
 * One question of the EDA: its answer as the headline, one large chart, and the rest folded away. The folded charts
 * are made when they are opened, so a new department moves only what can be seen.
 */
export function Topic({ id, title, text, why, controls, table, more, moreLabel, children }: {
  id: string;
  /** the finding */
  title: string;
  text: ReactNode;
  /** what it meant for the model */
  why: ReactNode;
  controls?: ReactNode;
  table: ReactNode;
  more?: ReactNode;
  moreLabel?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-40 space-y-4 sm:scroll-mt-36">
      <figure className="panel flex min-w-0 flex-col gap-5 p-4 sm:p-7">
        {/* the headline leaves room for the filter that travels along above it */}
        <figcaption className="space-y-2">
          <h2 id={`${id}-title`} className="text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] xl:max-w-[calc(100%-23.5rem)] sm:text-[2.6rem]">{title}</h2>
          <p className="max-w-3xl sm:text-lg">{text}</p>
        </figcaption>
        {controls ? <div className="flex flex-wrap items-end gap-x-8 gap-y-4">{controls}</div> : null}
        <div className="-mx-4 sm:mx-0">{children}</div>
        <p className="max-w-3xl">
          <strong>For the model:</strong> {why}
        </p>
        <Fold icon={<Table2 aria-hidden className="size-4" />} label="The numbers">
          <div className="mt-3 max-h-96 overflow-y-auto">{table}</div>
        </Fold>
      </figure>
      {more ? (
        <Fold label={moreLabel!} big>
          <div className="mt-4 grid gap-6 xl:grid-cols-2 [&>.wide]:xl:col-span-2">{more}</div>
        </Fold>
      ) : null}
    </section>
  );
}

function Fold({ label, icon, big = false, children }: { label: string; icon?: ReactNode; big?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="group/fold" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className={big ? "key key-plain min-h-13 w-fit max-w-full cursor-pointer px-5 text-left text-lg" : "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control bg-surface-sunken px-3.5 font-medium transition-colors duration-[var(--motion-fast)] hover:bg-surface-muted active:bg-border-subtle"}>
        {icon}
        {label}
        <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform duration-[var(--motion-fast)] group-open/fold:rotate-180 motion-reduce:transition-none" />
      </summary>
      {open ? children : null}
    </details>
  );
}
