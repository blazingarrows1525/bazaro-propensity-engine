import { Database, FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ProvenanceKind = "real" | "synthetic";

const STYLES: Record<ProvenanceKind, { label: string; className: string; Icon: typeof Database }> = {
  real: { label: "REAL", className: "border-target-a bg-target-a-tint text-[#134a9f]", Icon: Database },
  // line style carries provenance (ART_DIRECTION): simulated data gets a dashed border, as in the approved prototype (V-14)
  synthetic: { label: "SYNTHETIC", className: "border-dashed border-target-b bg-target-b-tint text-target-b-deep", Icon: FlaskConical },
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

export const SYNTHETIC_TEXT = "The households and their shopping are real. Who joins is simulated. These results say nothing about real sign-ups.";

/** The notice above the first number of the simulated page. */
export function SyntheticBanner({ children }: { children?: ReactNode }) {
  return (
    <div role="note" aria-label="Synthetic data notice" className="relative z-[2] flex gap-3 rounded-card border-2 border-dashed border-target-b bg-target-b-tint px-5 py-4 text-target-b-deep sm:text-lg">
      <FlaskConical aria-hidden className="mt-1 size-5 shrink-0" />
      <p>
        <strong className="font-semibold tracking-wide">SYNTHETIC.</strong> {children ?? SYNTHETIC_TEXT}
      </p>
    </div>
  );
}
