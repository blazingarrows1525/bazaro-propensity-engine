import Link from "next/link";
import { BrandMark } from "@/components/shell/brand";

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface-muted">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <BrandMark />
            <span className="font-display font-semibold">Bazaro Propensity Engine</span>
          </div>
          <p className="max-w-md text-muted-foreground">
            A training and research prototype. Bazaro is a fictional retailer; nothing here is connected to real Bazaro stores,
            customers or campaigns, and nothing here is a production system.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-semibold">Data provenance</p>
          <ul className="space-y-1 text-muted-foreground">
            <li><strong className="text-target-a">REAL</strong> — Target A: dunnhumby <i>The Complete Journey</i>, a US grocer (relative days, US dollars), academic use.</li>
            <li><strong className="text-target-b-deep">SYNTHETIC</strong> — Target B: simulated membership on the same real households.</li>
            <li><strong className="text-external">EXTERNAL STUDY</strong> — X5 RetailHero uplift experiment, a different retailer.</li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-semibold">Explore</p>
          <ul className="space-y-1">
            <li><Link className="hover:underline active:opacity-70" href="/app/overview">Analytics workspace</Link></li>
            <li><Link className="hover:underline active:opacity-70" href="/methodology">Methodology</Link></li>
            <li><Link className="hover:underline active:opacity-70" href="/app/data-quality">Data quality and lineage</Link></li>
            <li><Link className="hover:underline active:opacity-70" href="/graphify">Project knowledge map (Graphify)</Link></li>
          </ul>
          <p className="pt-2 text-xs text-muted-foreground">Propensity estimates who is likely to buy; it does not measure what a campaign causes.</p>
        </div>
      </div>
    </footer>
  );
}
