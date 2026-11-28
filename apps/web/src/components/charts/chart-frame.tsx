import { ChevronDown, Table2 } from "lucide-react";
import type { ReactNode } from "react";
import { ProvenanceBadge, type ProvenanceKind } from "@/components/provenance/provenance";

/**
 * Every chart: a title, a one-line definition, the provenance and source, and a "View data table"
 * disclosure with the exact values (native <details>, so it works without JavaScript).
 */
export function ChartFrame({
  title,
  description,
  provenance,
  source,
  table,
  children,
  summary,
}: {
  title: string;
  description: ReactNode;
  provenance: ProvenanceKind;
  source: string;
  table: ReactNode;
  children: ReactNode;
  /** Screen-reader summary of what the chart shows. */
  summary: string;
}) {
  return (
    <figure className="min-w-0 space-y-3 rounded-card border border-border-subtle bg-surface p-4 sm:p-5">
      {/* The title block claims a fixed 10rem whatever its text (basis 40), so the badge stays beside the
          title whatever the description's length (V-17); only when 10rem and the badge no longer fit, as at
          200% text in a narrow card, does the badge drop below. min-w-0 lets the block, alone on its line,
          shrink to a card narrower than 10rem instead of spilling out of it. */}
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="min-w-0 grow basis-40 space-y-1">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <ProvenanceBadge kind={provenance} className="ml-auto shrink-0" />
      </div>
      <div role="img" aria-label={summary}>
        {children}
      </div>
      <figcaption className="text-xs text-muted-foreground">Source: {source}</figcaption>
      <details className="group text-sm">
        <summary className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control px-1.5 font-medium text-foreground transition-colors duration-[var(--motion-fast)] hover:bg-surface-muted active:bg-border-subtle group-open:bg-surface-muted">
          <Table2 aria-hidden className="size-4" />
          <span className="group-open:hidden">View data table</span>
          <span className="hidden group-open:inline">Hide data table</span>
          <ChevronDown aria-hidden className="size-4 transition-transform duration-[var(--motion-fast)] group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="mt-2">{table}</div>
      </details>
    </figure>
  );
}
