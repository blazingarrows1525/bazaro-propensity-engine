import type { View } from "@/lib/eda-view";
import { shopNumbers } from "@/lib/story";

/** The five numbers of the shop, or of one department. */
export function ShopNumbers({ view }: { view: View }) {
  return (
    <section aria-label={`${view.name} in five numbers`} className="@container">
      <dl className="grid grid-cols-2 gap-4 @3xl:grid-cols-5">
        {shopNumbers(view).map((k) => (
          <div key={k.name} data-kpi className="panel flex min-w-0 flex-col p-5 first:col-span-2 max-[24rem]:p-4 @3xl:first:col-span-1">
            <dt className="font-bold">{k.name}</dt>
            <dd className="mt-1 text-[1.7rem] font-extrabold leading-tight tracking-[-0.03em] text-target-a [font-stretch:112%] sm:text-[2rem]">{k.value}</dd>
            <dd className="mt-1 text-[0.9375rem] leading-snug text-muted-foreground">{k.exact}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
