"use client";

import { Search } from "lucide-react";
import { useMemo, useState, type PointerEvent } from "react";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import type { EdaDoc } from "@/lib/schemas/export";
import { cn } from "@/lib/utils";
import { Frame } from "./frame";
import { Bubble, useWidth } from "@/components/charts/plot";
import { Ranked } from "./ranked";
import { count, pct, usdShort } from "@/components/charts/scale";

type Measure = "own_brand_share" | "sales" | "baskets" | "households";
const MEASURES: Record<Measure, { label: string; text: (v: number) => string }> = {
  own_brand_share: { label: "Own-brand share", text: (v) => pct(v, 1) },
  sales: { label: "Sales", text: usdShort },
  baskets: { label: "Trips", text: count },
  households: { label: "Households", text: count },
};

/** The fifteen biggest departments, in order of whichever measure is asked for. */
export function DepartmentRanking({ departments }: { departments: EdaDoc["departments"] }) {
  const [measure, setMeasure] = useState<Measure>("own_brand_share");
  const m = MEASURES[measure];
  return (
    <Frame
      title="Own brand depends on the department"
      note="The store's own brand is 27.8% of sales overall, but about 5% of fresh meat and over half of the bakery. Grocery sells about four times as much as the next department."
      meaning="Target A asks about own brand within one category, not in the store as a whole."
      controls={<Choice label="Order by" value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: MEASURES[k].label }))} />}
      table={
        <DataTable
          caption="The 15 biggest departments"
          captionHidden
          dense
          rows={[...departments].sort((a, b) => b[measure] - a[measure])}
          rowKey={(d) => d.key}
          columns={[
            { key: "n", header: "Department", cell: (d) => d.name },
            ...(Object.keys(MEASURES) as Measure[]).map((k) => ({ key: k, header: MEASURES[k].label, align: "right" as const, cell: (d: EdaDoc["departments"][number]) => MEASURES[k].text(d[k]) })),
          ]}
        />
      }
    >
      <Ranked order rows={departments.map((d) => ({ key: d.key, name: d.name, value: d[measure] }))} max={Math.max(...departments.map((d) => d[measure]))} text={m.text} />
    </Frame>
  );
}

type Category = EdaDoc["categories"][number];
const BOX = { left: 52, right: 18, top: 18, bottom: 46 };
/** named on the map itself, where there is room; every dot answers the pointer */
const DIRECT = ["Milk", "Cheese", "Eggs", "Bread", "Cream & cottage cheese"];

/** All 92 categories: find one in the list or on the map, and see how its shoppers' past changes the rate. */
export function CategoryExplorer({ categories, history }: { categories: EdaDoc["categories"]; history: EdaDoc["history"] }) {
  const [key, setKey] = useState(categories[0]!.key);
  const [query, setQuery] = useState("");
  const chosen = categories.find((c) => c.key === key)!;
  const words = query.trim().toLowerCase();
  const found = words ? categories.filter((c) => c.name.toLowerCase().includes(words)) : categories;
  return (
    <Frame
      title="92 categories, each its own market"
      note="Each dot is a category. The further right, the more households had bought its own brand before; the higher, the more did so again within 30 days of an offer. Milk reaches 73%, but half of all categories stay under 5%."
      meaning="habit carries the prediction, and it differs by category. So the model scores a household and a category together."
      table={
        <DataTable
          caption="Own-brand purchase rate by category"
          captionHidden
          dense
          rows={[...categories]}
          rowKey={(c) => c.key}
          columns={[
            { key: "n", header: "Category", cell: (c) => c.name },
            { key: "r", header: "Bought within 30 days", align: "right", cell: (c) => pct(c.rate, 1) },
            { key: "h", header: "Had bought it before", align: "right", cell: (c) => pct(c.habit, 1) },
            { key: "o", header: "Offers", align: "right", cell: (c) => count(c.n) },
          ]}
        />
      }
    >
      <div className="@container">
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
        <CategoryMap categories={categories} found={words ? new Set(found.map((c) => c.key)) : null} chosen={chosen} onChoose={setKey} />
        <div className="min-w-0 space-y-3">
          <label className="relative block">
            <span className="sr-only">Find a category</span>
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a category, such as eggs"
              className="h-12 w-full rounded-control border-2 border-border-control bg-surface pl-11 pr-3 placeholder:text-muted-foreground"
            />
          </label>
          <p role="status" className="sr-only">
            {words ? `${found.length} categories found` : ""}
          </p>
          <ul aria-label="Categories, highest rate first" className="h-72 overflow-y-auto overscroll-contain rounded-xl border-2 border-border-subtle @3xl:h-[24.5rem]">
            {found.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  aria-pressed={c.key === key}
                  onClick={() => setKey(c.key)}
                  className={cn("flex min-h-11 w-full items-center justify-between gap-3 px-3.5 text-left transition-colors duration-[var(--motion-fast)]", c.key === key ? "bg-gold font-bold" : "hover:bg-surface-sunken active:bg-surface-muted")}
                >
                  <span className="min-w-0">{c.name}</span>
                  <span className="tabular">{pct(c.rate, c.rate < 0.1 ? 1 : 0)}</span>
                </button>
              </li>
            ))}
            {found.length ? null : <li className="p-4 text-muted-foreground">No category has “{query}” in its name. Try a shorter word.</li>}
          </ul>
        </div>
      </div>
      </div>
      <div className="rounded-2xl bg-surface-sunken p-4 sm:p-6">
        <p className="text-lg">
          <strong className="text-xl font-extrabold">{chosen.name}</strong>: {pct(chosen.rate, 1)} of {count(chosen.n)} offers ended in an own-brand purchase, and {pct(chosen.habit)} went to households that had bought it before.
        </p>
        <h4 className="mb-3 mt-4 font-bold">Purchase rate by when the household last bought {chosen.name.toLowerCase()} from the own brand</h4>
        <Ranked
          rows={history.map((h, i) => ({ key: h.key, name: h.name, value: chosen.by_history[i] ?? null, beside: h.rate }))}
          max={1}
          text={(v) => pct(v)}
          narrow="too few"
        />
        <p className="mt-3 text-muted-foreground">The dark tick is the average of all categories. “Too few” means under 30 offers.</p>
      </div>
    </Frame>
  );
}

function CategoryMap({ categories, found, chosen, onChoose }: { categories: readonly Category[]; found: Set<string> | null; chosen: Category; onChoose: (key: string) => void }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [near, setNear] = useState<Category | null>(null);
  const height = Math.min(470, Math.max(340, width * 0.72));
  const [inner, high] = [width - BOX.left - BOX.right, height - BOX.top - BOX.bottom];
  const x = (v: number) => BOX.left + v * inner;
  const y = (v: number) => BOX.top + high - (v / 0.8) * high;
  const live = useMemo(() => (found ? categories.filter((c) => found.has(c.key)) : categories), [categories, found]);
  const nearest = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const [px, py] = [e.clientX - b.left, e.clientY - b.top];
    const best = live.reduce<{ c: Category | null; d: number }>((a, c) => {
      const d = Math.hypot(x(c.habit) - px, y(c.rate) - py);
      return d < a.d ? { c, d } : a;
    }, { c: null, d: 46 });
    return best.c;
  };
  return (
    // the list beside it is the keyboard's way in; this map is the pointer's
    <div ref={ref} aria-hidden className="relative min-w-0 cursor-pointer touch-pan-y select-none" onPointerMove={(e) => setNear(nearest(e))} onPointerLeave={() => setNear(null)} onPointerDown={(e) => setNear(nearest(e))} onClick={() => near && onChoose(near.key)}>
      <svg width={width} height={height} className="block max-w-full overflow-visible">
        {[0, 0.2, 0.4, 0.6, 0.8].map((t) => (
          <g key={t} transform={`translate(0 ${y(t)})`}>
            <line x1={BOX.left} x2={width - BOX.right} stroke="var(--border-subtle)" />
            <text x={BOX.left - 10} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[13px]">{pct(t)}</text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <text key={t} x={x(t)} y={height - 24} textAnchor="middle" className="fill-muted-foreground text-[13px]">{pct(t)}</text>
        ))}
        <text x={BOX.left + inner / 2} y={height - 4} textAnchor="middle" className="fill-foreground text-[13.5px] font-semibold">had bought its own brand before</text>
        <text x={BOX.left + 6} y={12} className="fill-foreground text-[13.5px] font-semibold">bought it within 30 days</text>
        {categories.map((c) => {
          const out = found && !found.has(c.key);
          const on = c.key === chosen.key;
          return <circle key={c.key} cx={x(c.habit)} cy={y(c.rate)} r={on ? 11 : near?.key === c.key ? 10 : 7} fill={on ? "var(--accent-gold)" : out ? "var(--border-subtle)" : "var(--target-a)"} fillOpacity={on ? 1 : 0.82} stroke={on ? "var(--foreground)" : "#fff"} strokeWidth={on ? 2.5 : 1.5} className="chart-dot" />;
        })}
        {categories.map((c) =>
          DIRECT.slice(0, width < 520 ? 3 : 5).includes(c.name) || c.key === chosen.key ? (
            <text key={c.key} x={x(c.habit) - 14} y={y(c.rate)} dy="0.32em" textAnchor="end" className={cn("fill-foreground text-[13.5px]", c.key === chosen.key ? "font-extrabold" : "font-semibold")} stroke="var(--surface)" strokeWidth={4} paintOrder="stroke">
              {c.name}
            </text>
          ) : null,
        )}
      </svg>
      {near && near.key !== chosen.key ? <Bubble reading={{ value: near.name, note: `${pct(near.rate, 1)} bought it within 30 days`, more: `${pct(near.habit)} had bought it before` }} x={x(near.habit)} y={y(near.rate)} width={width} /> : null}
    </div>
  );
}
