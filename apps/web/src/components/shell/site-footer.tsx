import Link from "next/link";
import { BrandMark } from "@/components/shell/brand";

const LINK = "inline-block py-1 underline decoration-white/40 underline-offset-4 hover:decoration-gold active:opacity-70";

export function SiteFooter() {
  return (
    <footer className="on-dark relative z-[2] bg-foreground text-white">
      <div className="mx-auto grid max-w-[92rem] gap-10 px-4 pb-24 pt-14 sm:px-8 md:grid-cols-[1.3fr_1.2fr_0.9fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="text-xl font-extrabold tracking-[-0.03em] [font-stretch:125%]">Bazaro Propensity Engine</span>
          </div>
          <p className="max-w-md text-white/85">
            A training and research prototype. Bazaro is a fictional retailer; nothing here is connected to real Bazaro stores,
            customers or campaigns, and nothing here is a production system.
          </p>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg font-bold">Data provenance</h2>
          <ul className="space-y-2 text-white/85">
            <li><strong className="text-white">REAL</strong> — Target A: dunnhumby <i>The Complete Journey</i>, a US grocer (relative days, US dollars), academic use.</li>
            <li><strong className="text-white">SYNTHETIC</strong> — Target B: simulated membership on the same real households.</li>
            <li><strong className="text-white">EXTERNAL STUDY</strong> — X5 RetailHero uplift experiment, a different retailer.</li>
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg font-bold">Explore</h2>
          <ul className="space-y-1">
            <li><Link className={LINK} href="/app/overview">Analytics workspace</Link></li>
            <li><Link className={LINK} href="/app/data-exploration">Data exploration (EDA)</Link></li>
            <li><Link className={LINK} href="/methodology">Methodology</Link></li>
            <li><Link className={LINK} href="/app/data-quality">Data quality and lineage</Link></li>
            <li><Link className={LINK} href="/graphify">Project knowledge map (Graphify)</Link></li>
          </ul>
          <p className="pt-2 text-[0.9375rem] text-white/85">Propensity estimates who is likely to buy; it does not measure what a campaign causes.</p>
        </div>
      </div>
    </footer>
  );
}
