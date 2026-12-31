import { BrandMark } from "@/components/shell/brand";

export function SiteFooter() {
  return (
    <footer className="on-dark relative z-[2] bg-foreground text-white">
      <div className="mx-auto flex max-w-[92rem] flex-wrap items-center gap-x-10 gap-y-4 px-4 pb-20 pt-10 sm:px-8">
        <span className="flex items-center gap-3 text-xl font-extrabold tracking-[-0.03em] [font-stretch:125%]">
          <BrandMark /> Bazaro Propensity Engine
        </span>
        <p className="max-w-2xl text-white/85">
          A training project. Bazaro is a made-up shop. The shopping data is real and comes from a US grocer (dunnhumby, <i>The Complete Journey</i>). The membership test is SYNTHETIC.
        </p>
      </div>
    </footer>
  );
}
