import { PriceShelf } from "@/components/dashboard/price-shelf";
import type { EdaDoc } from "@/lib/schemas/export";
import { kpisOf } from "./kpis";
import type { View } from "./view";

/** The scorecard: twelve KPIs that follow the department filter. */
export function Numbers({ eda, view }: { eda: EdaDoc; view: View }) {
  return (
    <section id="numbers" aria-labelledby="numbers-title" className="@container scroll-mt-26 rounded-[1.75rem] bg-sky p-4 pb-8 sm:scroll-mt-14 sm:p-7 sm:pb-9">
      <h2 id="numbers-title" className="px-1.5 text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:px-2.5 sm:text-[2.6rem] xl:max-w-[calc(100%-23.5rem)]">
        {view.all ? "The whole store" : view.name} in twelve numbers
      </h2>
      {kpisOf(eda, view).map((shelf) => (
        <div key={shelf.title} className="mt-7">
          <h3 className="mb-3 px-1.5 text-xl font-extrabold sm:px-2.5">{shelf.title}</h3>
          <PriceShelf kpis={shelf.kpis} />
        </div>
      ))}
    </section>
  );
}
