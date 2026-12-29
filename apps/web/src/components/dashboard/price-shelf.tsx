import { Definition } from "@/components/ui/definition";
import type { Kpi } from "@/components/eda/kpis";

/** KPIs as the price labels on a shop shelf: the simple number large, the exact one in small print. */
export function PriceShelf({ kpis }: { kpis: readonly Kpi[] }) {
  return (
    <dl className="grid grid-cols-1 gap-y-7 min-[23rem]:grid-cols-2 @4xl:grid-cols-4">
      {kpis.map((k) => (
        <div key={k.name} data-kpi className="price-label min-w-0">
          <dt className="flex items-start justify-between gap-1 font-semibold leading-snug">
            <span className="min-w-0">{k.name}</span>
            <Definition term={k.name}>{k.how}</Definition>
          </dt>
          <dd className="mt-1.5 text-balance text-[1.55rem] font-extrabold leading-none tracking-[-0.035em] [font-stretch:112%] sm:text-[2.1rem]">{k.value}</dd>
          <dd className="mt-2.5 text-pretty text-[0.9375rem] leading-snug text-muted-foreground">{k.exact}</dd>
        </div>
      ))}
    </dl>
  );
}
