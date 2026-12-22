"use client";

import { useMemo } from "react";
import type { Reading } from "@/components/charts/plot";
import { count, pct, usdShort } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { Frame } from "./frame";
import { DepartmentRanking } from "./products";
import { Ranked } from "./ranked";
import { Topic } from "./topic";
import { SHORT, type View } from "./view";

const times = (v: number) => `${v.toFixed(1)} times`;

/** Which departments share a basket more often than chance would have it. */
export function Baskets({ view, eda, onChoose }: { view: View; eda: EdaDoc; onChoose: (key: string) => void }) {
  const { departments, lift, share } = eda.together;
  const nameOf = (i: number) => eda.departments.find((d) => d.key === departments[i])!.name;
  const row = view.all ? null : departments.indexOf(view.key);
  const best = departments
    .flatMap((_, r) => departments.map((_, c) => ({ r, c, v: lift[r]![c] ?? 0 })))
    .filter((x) => row === null || x.r === row)
    .reduce((a, b) => (b.v > a.v ? b : a));
  const alone = best.v < 1;
  const read = (t: Tower): Reading => {
    const v = lift[t.row]![t.col];
    const [a, b] = [nameOf(t.row), nameOf(t.col)];
    if (t.row === t.col) return { value: a, note: "the same department" };
    if (v == null) return { value: "Too few shared baskets to show", note: `${a} and ${b.toLowerCase()}` };
    return { value: `${times(v)} chance`, note: `${a} and ${b.toLowerCase()}`, more: `${pct(share[t.row]![t.col]!)} of baskets with ${a.toLowerCase()}` };
  };
  const data = useMemo(() => ({ values: lift, shades: lift.map((r) => r.map((v) => (v === null ? null : Math.min(1, Math.max(0.05, (v - 0.7) / 1.8))))), level: { at: 1, text: "chance" } }), [lift]);
  const names = departments.map((_, i) => nameOf(i));
  return (
    <Topic
      id="baskets"
      title={alone ? `${view.name}: bought on its own` : `${nameOf(best.r)} and ${nameOf(best.c).toLowerCase()} share a basket`}
      text={
        alone ? (
          <>Hardly anything is bought on the same receipt.</>
        ) : (
          <>
            <strong>{times(best.v)}</strong> as often as chance would have it. What rises through the glass sheet is bought together more than chance explains.
          </>
        )
      }
      why="it shows which offers could go together. No model uses it."
      table={
        <DataTable
          caption="How many times as often as chance two departments share a basket"
          captionHidden
          dense
          rows={departments.map((_, r) => ({ r }))}
          rowKey={(q) => String(q.r)}
          columns={[{ key: "d", header: "Department", cell: (q) => names[q.r] }, ...names.map((name, c) => ({ key: name, header: name, align: "right" as const, cell: (q: { r: number }) => (q.r === c ? "" : lift[q.r]![c] == null ? "too few" : lift[q.r]![c]!.toFixed(2)) }))]}
        />
      }
      moreLabel={view.all ? "Which products go together, and what sells most" : `Which products go with ${view.low}, and what sells most in it`}
      more={
        <>
          <Pairs view={view} />
          {view.shelf ? <Shelf view={view} /> : <DepartmentRanking departments={eda.departments} />}
        </>
      }
    >
      <TowerChart
        ground="salmon"
        label={`How often ten departments share a basket, against chance. The strongest pair${view.all ? "" : ` with ${view.low}`} is ${nameOf(best.r)} and ${nameOf(best.c)}, ${times(best.v)} chance.`}
        rows={departments.map((d) => SHORT[d]!)}
        cols={departments.map((d) => SHORT[d]!)}
        data={data}
        row={row}
        read={read}
        text={(v) => v.toFixed(1)}
        onPick={(t) => onChoose(departments[t.row]!)}
        hint="Tap a tower to choose its department."
      />
    </Topic>
  );
}

function Pairs({ view }: { view: View }) {
  const { pairs } = view;
  const top = pairs[0];
  return (
    <Frame
      title="Products bought together"
      note={
        top ? (
          <>
            <strong>{pct(top.share)}</strong> of baskets with {top.a.toLowerCase()} also hold {top.b.toLowerCase()}, against {pct(top.usual, top.usual < 0.1 ? 1 : 0)} of all baskets.
          </>
        ) : (
          "No pair of products shares 500 baskets."
        )
      }
      table={
        <DataTable
          caption="Pairs of products and how often they share a basket"
          captionHidden
          dense
          rows={[...pairs]}
          rowKey={(p) => `${p.a} ${p.b}`}
          columns={[
            { key: "a", header: "Baskets with", cell: (p) => p.a },
            { key: "b", header: "Also hold", cell: (p) => p.b },
            { key: "s", header: "Share", align: "right", cell: (p) => pct(p.share, 1) },
            { key: "u", header: "Of all baskets", align: "right", cell: (p) => pct(p.usual, 1) },
            { key: "l", header: "Times chance", align: "right", cell: (p) => p.lift.toFixed(1) },
            { key: "n", header: "Baskets", align: "right", cell: (p) => count(p.baskets) },
          ]}
        />
      }
    >
      <Ranked rows={pairs.map((p) => ({ key: `${p.a} ${p.b}`, name: `${p.a} + ${p.b.toLowerCase()}`, value: p.lift, beside: 1 }))} max={Math.max(2, ...pairs.map((p) => p.lift))} text={(v) => times(v)} />
      <p className="text-muted-foreground">Times as often as chance, the dark tick.</p>
    </Frame>
  );
}

function Shelf({ view }: { view: View }) {
  const shelf = view.shelf!;
  return (
    <Frame
      title={`What sells most in ${view.low}`}
      note={
        <>
          {shelf[0]!.name}: <strong>{usdShort(shelf[0]!.sales)}</strong> in two years, {pct(shelf[0]!.own_brand_share)} of it own brand.
        </>
      }
      table={
        <DataTable
          caption={`Best-selling products in ${view.low}`}
          captionHidden
          dense
          rows={[...shelf]}
          rowKey={(s) => s.name}
          columns={[
            { key: "n", header: "Product", cell: (s) => s.name },
            { key: "s", header: "Sales", align: "right", cell: (s) => usdShort(s.sales) },
            { key: "o", header: "Own brand", align: "right", cell: (s) => pct(s.own_brand_share, 1) },
            { key: "b", header: "Baskets", align: "right", cell: (s) => count(s.baskets) },
            { key: "h", header: "Households", align: "right", cell: (s) => count(s.households) },
          ]}
        />
      }
    >
      <Ranked rows={shelf.map((s) => ({ key: s.name, name: s.name, value: s.sales }))} max={shelf[0]!.sales} text={usdShort} />
    </Frame>
  );
}
