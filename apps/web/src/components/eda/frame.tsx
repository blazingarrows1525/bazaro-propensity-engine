import { ChevronDown, Table2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One chart of the EDA: what it shows, what it means for the model, and every value as a table. */
export function Frame({
  title,
  children,
  controls,
  note,
  meaning,
  table,
  className,
}: {
  title: string;
  children: ReactNode;
  controls?: ReactNode;
  /** the finding, in a sentence or two */
  note: ReactNode;
  meaning?: ReactNode;
  table: ReactNode;
  className?: string;
}) {
  return (
    <figure className={cn("panel flex min-w-0 flex-col gap-5 p-4 sm:p-7", className)}>
      <figcaption className="space-y-1.5">
        <h3 className="text-xl font-extrabold sm:text-2xl">{title}</h3>
        <p className="max-w-3xl">{note}</p>
      </figcaption>
      {controls ? <div className="flex flex-wrap items-end gap-x-8 gap-y-4">{controls}</div> : null}
      {children}
      {meaning ? (
        <p className="mt-auto max-w-3xl text-muted-foreground">
          <strong className="text-foreground">What it means:</strong> {meaning}
        </p>
      ) : null}
      <details className={cn("group", !meaning && "mt-auto")}>
        <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control bg-surface-sunken px-3.5 font-medium transition-colors duration-[var(--motion-fast)] hover:bg-surface-muted active:bg-border-subtle">
          <Table2 aria-hidden className="size-4" />
          <span className="group-open:hidden">View as a table</span>
          <span className="hidden group-open:inline">Hide the table</span>
          <ChevronDown aria-hidden className="size-4 transition-transform duration-[var(--motion-fast)] group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="mt-3 max-h-96 overflow-y-auto">{table}</div>
      </details>
    </figure>
  );
}
