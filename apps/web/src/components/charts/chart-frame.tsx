import { Table2 } from "lucide-react";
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
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <ProvenanceBadge kind={provenance} />
      </div>
      <div role="img" aria-label={summary}>
        {children}
      </div>
      <figcaption className="text-xs text-muted-foreground">Source: {source}</figcaption>
      <details className="group text-sm">
        <summary className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-1 font-medium text-foreground hover:bg-surface-muted">
          <Table2 aria-hidden className="size-4" /> View data table
        </summary>
        <div className="mt-2">{table}</div>
      </details>
    </figure>
  );
}
