import type { CSSProperties } from "react";
import { money } from "@/components/charts/scale";
import type { BestList } from "@/lib/offer-curve";
import { cn } from "@/lib/utils";

/** The best list for each offer: a bar as long as the list. Every row is a key that opens that offer in the planner. */
export function OfferLists({ lists, chosen, onChoose }: { lists: readonly BestList[]; chosen: string; onChoose: (list: BestList) => void }) {
  return (
    <div className="@container">
      <ul className="grid gap-x-8 gap-y-1.5 @4xl:grid-flow-col @4xl:grid-cols-2 @4xl:grid-rows-[repeat(var(--half),auto)]" style={{ "--half": Math.ceil(lists.length / 2) } as CSSProperties}>
        {lists.map((l) => (
          <li key={l.key}>
            <button
              type="button"
              aria-pressed={l.key === chosen}
              onClick={() => onChoose(l)}
              className={cn(
                "grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_3.75rem] items-center gap-x-3 gap-y-1 rounded-control px-2.5 py-1.5 text-left transition-colors duration-[var(--motion-fast)] hover:bg-surface-sunken active:bg-surface-muted",
                "@min-[34rem]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_5rem_3.75rem] @4xl:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_4.75rem_3.5rem]",
                "aria-pressed:bg-gold aria-pressed:hover:bg-gold",
              )}
            >
              <span className="min-w-0 font-medium leading-snug">{l.display}</span>
              <span className="whitespace-nowrap text-right font-bold tabular @min-[34rem]:order-1">{l.share === 0 ? "nobody" : l.share === 100 ? "everyone" : `top ${l.share}%`}</span>
              <span className="whitespace-nowrap text-right tabular @min-[34rem]:order-2">{money(l.margin)}</span>
              <span aria-hidden className="col-span-full h-3 overflow-hidden rounded-full bg-surface-muted @min-[34rem]:col-span-1 @min-[34rem]:h-4">
                <span className="block h-full w-[calc(100%*var(--share))] rounded-full bg-target-a transition-[width] duration-[var(--motion-spring)] ease-[var(--ease-spring-soft)]" style={{ "--share": l.share / 100 } as CSSProperties} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
