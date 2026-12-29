"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { count, pct, usdShort } from "@/components/charts/scale";
import type { EdaDoc } from "@/lib/schemas/export";
import { Campaigns } from "./campaigns";
import { CouponResponse } from "./coupons";
import { Shoppers } from "./groups";
import { Numbers } from "./numbers";
import { Seasons } from "./seasons";
import { Signals } from "./signals";
import { Baskets } from "./together";
import { Value } from "./value";
import { ALL, viewOf } from "./view";
import { Week } from "./week";

/** The whole EDA behind one filter: choose a department once, and every headline, chart and table follows. */
export function EdaDashboard({ eda }: { eda: EdaDoc }) {
  const [department, setDepartment] = useState(ALL);
  const key = useDeferredValue(department); // the control answers at once, the charts right after it
  const view = useMemo(() => viewOf(eda, key), [eda, key]);
  // a second tap on the same department goes back to the whole store
  const choose = useCallback((k: string) => setDepartment((now) => (now === k ? ALL : k)), []);
  const { totals } = view;
  return (
    <div className="space-y-14">
      <DepartmentBar eda={eda} value={department} onChange={setDepartment} />
      <p data-figures role="status" className="max-w-5xl text-balance text-[1.7rem] font-medium leading-[1.25] tracking-[-0.02em] sm:text-[2.1rem] xl:-mt-29! xl:min-h-15 xl:max-w-[calc(100%-27rem)]">
        {view.name}: <b className="font-extrabold">{usdShort(totals.sales)}</b> in <b className="font-extrabold">{count(totals.baskets)}</b> baskets from <b className="font-extrabold">{count(totals.households)}</b> households. <b className="font-extrabold">{pct(totals.own, 1)}</b> of it is own brand.
      </p>
      <Numbers eda={eda} view={view} />
      <Week view={view} eda={eda} />
      <Seasons view={view} eda={eda} onChoose={choose} />
      <Shoppers view={view} minimum={eda.privacy.min_households} />
      <Value view={view} />
      <Baskets view={view} eda={eda} onChoose={choose} />
      <Campaigns view={view} eda={eda} />
      <CouponResponse view={view} eda={eda} />
      <Signals view={view} eda={eda} />
    </div>
  );
}

function DepartmentBar({ eda, value, onChange }: { eda: EdaDoc; value: string; onChange: (key: string) => void }) {
  const options = [{ key: ALL, name: "Whole store" }, ...eda.filters.map((k) => ({ key: k, name: eda.departments.find((d) => d.key === k)!.name }))];
  const at = options.findIndex((o) => o.key === value);
  const step = (by: number) => onChange(options[(at + by + options.length) % options.length]!.key);
  return (
    <div className="pointer-events-none sticky top-[calc(var(--header,4.5rem)+0.75rem)] z-20 flex justify-center sm:justify-end">
      <div role="group" aria-label="Filter for every chart on this page" className="on-dark pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-foreground p-2 text-white shadow-[0_14px_30px_-12px_rgb(10_16_64/0.6)]">
        <button type="button" className="key size-11 shrink-0 rounded-full!" aria-label="Previous department" onClick={() => step(-1)}>
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <label className="relative flex min-w-0 items-center">
          <span className="hidden pl-2 pr-1 font-medium opacity-80 sm:block">Department</span>
          <span className="sr-only sm:hidden">Department</span>
          <select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-[13rem] min-w-0 cursor-pointer appearance-none truncate rounded-full bg-transparent pl-3 pr-9 text-lg font-bold hover:bg-white/10 [&>option]:bg-foreground">
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.name}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-5" />
        </label>
        <button type="button" className="key size-11 shrink-0 rounded-full!" aria-label="Next department" onClick={() => step(1)}>
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}
