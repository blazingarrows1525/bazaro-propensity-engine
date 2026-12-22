import { Building2, Database, FlaskConical, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ProvenanceKind = "real" | "synthetic" | "external";

const STYLES: Record<ProvenanceKind, { label: string; className: string; Icon: typeof Database }> = {
  real: { label: "REAL", className: "border-target-a bg-target-a-tint text-[#134a9f]", Icon: Database },
  // line style carries provenance (ART_DIRECTION): simulated data gets a dashed border, as in the approved prototype (V-14)
  synthetic: { label: "SYNTHETIC", className: "border-dashed border-target-b bg-target-b-tint text-target-b-deep", Icon: FlaskConical },
  external: { label: "EXTERNAL STUDY", className: "border-external bg-external-tint text-external", Icon: Building2 },
};

/** Provenance label: always text plus icon, never colour alone. */
export function ProvenanceBadge({
  kind,
  detail,
  className,
}: {
  kind: ProvenanceKind;
  detail?: string;
  className?: string;
}) {
  const s = STYLES[kind];
  return (
    <span
      data-provenance={kind}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold leading-5",
        s.className,
        className,
      )}
    >
      <s.Icon aria-hidden className="size-4 shrink-0" />
      <span>{s.label}</span>
      {detail ? <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{detail}</span> : null}
    </span>
  );
}

export const SYNTHETIC_TEXT =
  "Target B membership events and labels are simulated on real dunnhumby households. These results show that the pipeline learns the simulated process. They are not evidence about real membership signups.";

/** The persistent Target B banner. Placed above the first metric of every Target B view. */
export function SyntheticBanner({ children, compact = false }: { children?: ReactNode; compact?: boolean }) {
  return (
    <div
      role="note"
      aria-label="Synthetic data notice"
      className={cn(
        "relative z-[2] flex gap-3 rounded-card border-2 border-dashed border-target-b bg-target-b-tint text-target-b-deep",
        compact ? "px-4 py-3" : "px-5 py-4 text-lg",
      )}
    >
      <FlaskConical aria-hidden className={cn("shrink-0", compact ? "mt-0.5 size-4" : "mt-1 size-5")} />
      <p>
        <strong className="font-semibold tracking-wide">SYNTHETIC.</strong> {children ?? SYNTHETIC_TEXT}
      </p>
    </div>
  );
}

export function ExternalStudyNote({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="relative z-[2] flex gap-3 rounded-card bg-external-tint px-5 py-4">
      <Building2 aria-hidden className="mt-0.5 size-4 shrink-0 text-external" />
      <p>
        <strong className="font-semibold">EXTERNAL STUDY.</strong> {children}
      </p>
    </div>
  );
}

/**
 * A caveat, always with an icon and the word "Caveat", so it does not rely on colour. Each page has at
 * most one `main` caveat (amber): the one to read before its numbers. The others are quiet notes beside
 * what they qualify, with the same words; a page full of amber boxes made none of them stand out.
 */
export function Caveat({
  title,
  children,
  className,
  level = "main",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  level?: "main" | "note";
}) {
  const main = level === "main";
  return (
    <div
      role="note"
      data-caveat={level}
      className={cn(
        "relative z-[2] flex gap-3 rounded-card px-5 py-4",
        main ? "bg-warning-tint" : "bg-surface-sunken",
        className,
      )}
    >
      <TriangleAlert aria-hidden className={cn("mt-0.5 size-5 shrink-0", main ? "text-warning" : "text-muted-foreground")} />
      <div className="min-w-0">
        <p className={cn("font-bold", main ? "text-warning" : "text-foreground")}>Caveat{title ? `: ${title}` : ""}</p>
        <div className="mt-0.5 text-foreground">{children}</div>
      </div>
    </div>
  );
}
