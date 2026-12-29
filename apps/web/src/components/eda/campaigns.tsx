"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { Frame } from "./frame";
import { Topic } from "./topic";
import type { View } from "./view";
import { Bubble, Column, Plot, useReader, useWidth, type Reading } from "@/components/charts/plot";
import { count, dateOf, monthName, pct, ticks, usd } from "@/components/charts/scale";

// checked for colour blindness as a set of three (dataviz palette validator, 2026-12-22)
export const TYPES = {
  TypeA: { name: "Type A", color: "#1a5fd0" },
  TypeB: { name: "Type B", color: "#e0521f" },
  TypeC: { name: "Type C", color: "#12968a" },
} as const;
type Type = keyof typeof TYPES;
const ROW = 17;
const [FROM, TO] = [215, 725];

/** All thirty campaigns on one time line. */
export function CampaignTimeline({ campaigns, view }: { campaigns: EdaDoc["campaigns"]; view: View }) {
  const [shown, setShown] = useState<Type | null>(null);
  const [ref, width] = useWidth<HTMLDivElement>();
  const x = (day: number) => ((day - FROM) / (TO - FROM)) * width;
  const what = view.all ? "a coupon" : `a coupon for ${view.low}`;
  const used = (c: EdaDoc["campaigns"][number]) => {
    const n = c.redeemed[view.key];
    return n == null ? `a few used ${what}` : n === 0 ? `none used ${what}` : `${count(n)} used ${what}`;
  };
  const read = (i: number): Reading => {
    const c = campaigns[i]!;
    return { value: `${count(c.households)} households`, note: `${TYPES[c.type as Type].name}, ${dateOf(c.start).text} to ${dateOf(c.end).text}`, more: used(c) };
  };
  const row = (e: PointerEvent<HTMLDivElement>) => Math.min(campaigns.length - 1, Math.max(0, Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / ROW)));
  const { active, props, notes } = useReader({ n: campaigns.length, read, at: row, label: "Thirty campaigns over time. The five Type A campaigns reach the most households, up to 1,133." });
  const most = Math.max(...campaigns.map((c) => c.households));
  const months = Array.from({ length: TO - FROM }, (_, i) => FROM + i).flatMap((d) => {
    const t = dateOf(d);
    return t.date === 1 ? [{ d, month: t.month }] : [];
  });
  const per = width / months.length;
  const height = campaigns.length * ROW;
  return (
    <Frame
      title="Thirty campaigns, often at the same time"
      note="None ran in the first 32 weeks. After that they overlap, so a purchase cannot be credited to one of them. The thicker the bar, the more households."
      controls={
        <div role="group" aria-label="Campaign types" className="flex flex-wrap gap-2.5">
          {(Object.keys(TYPES) as Type[]).map((t) => (
            <button key={t} type="button" aria-pressed={shown === t} onClick={() => setShown(shown === t ? null : t)} className="key key-plain min-h-11 px-4">
              <span aria-hidden className="size-4 rounded" style={{ background: TYPES[t].color }} />
              {TYPES[t].name}, {campaigns.filter((c) => c.type === t).length}
            </button>
          ))}
        </div>
      }
      table={
        <DataTable
          caption="Campaigns"
          captionHidden
          dense
          rows={campaigns.map((c, i) => ({ ...c, i }))}
          rowKey={(c) => String(c.i)}
          columns={[
            { key: "t", header: "Type", cell: (c) => TYPES[c.type as Type].name },
            { key: "s", header: "From", cell: (c) => `day ${c.start} (${dateOf(c.start).text})` },
            { key: "e", header: "To", cell: (c) => `day ${c.end} (${dateOf(c.end).text})` },
            { key: "h", header: "Households", align: "right", cell: (c) => count(c.households) },
            { key: "u", header: `Used ${what}`, align: "right", cell: (c) => (c.redeemed[view.key] == null ? "under 10" : count(c.redeemed[view.key]!)) },
          ]}
        />
      }
    >
      <div ref={ref} className="relative min-w-0">
        <div
          {...props}
          className="touch-pan-y select-none rounded-md"
        >
          <svg width={width} height={height + 28} aria-hidden className="block max-w-full overflow-visible">
            {months.map((m, k) => (
              <g key={m.d} transform={`translate(${x(m.d)} 0)`}>
                <line y2={height} stroke="var(--border-subtle)" />
                {per > 44 || k % 3 === 0 ? <text y={height + 20} className="fill-muted-foreground text-[13px]">{monthName(m.month)}</text> : null}
              </g>
            ))}
            {active === null ? null : <rect x={0} y={active * ROW} width={width} height={ROW} rx={5} fill="var(--surface-sunken)" />}
            {campaigns.map((c, i) => {
              const thick = 5 + 10 * Math.sqrt(c.households / most);
              return <rect key={i} x={x(c.start)} y={(i + 0.5) * ROW - thick / 2} width={x(c.end) - x(c.start)} height={thick} rx={Math.min(4, thick / 2)} fill={TYPES[c.type as Type].color} opacity={(shown && shown !== c.type) || (active !== null && active !== i) ? 0.22 : 1} className="transition-[opacity] duration-[var(--motion-base)]" />;
            })}
          </svg>
        </div>
        {active === null ? null : <Bubble reading={read(active)} x={(x(campaigns[active]!.start) + x(campaigns[active]!.end)) / 2} y={active * ROW} width={width} />}
        {notes}
      </div>
    </Frame>
  );
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** What households had spent before any campaign began: those that later got one, and those that never did. */
export function Campaigns({ view, eda }: { view: View; eda: EdaDoc }) {
  const { exposed, never, band_edges: edges } = view.exposure;
  const rows = [
    { name: "Never got a campaign", short: "No campaign", ...never },
    { name: "Later got a campaign", short: "Campaign", ...exposed },
  ];
  const what = view.all ? "" : ` on ${view.low}`;
  const bands = ["$0", ...edges.map((e, i) => (i === edges.length - 1 ? `${usd(e).replace(/\.\d+$/, "")} or more` : `$${e === 0 ? 1 : count(e)} to $${count(edges[i + 1]!)}`))];
  const read = (t: Tower): Reading => {
    const g = rows[t.row]!;
    const v = g.bands[t.col]!;
    return { value: v === null ? `Fewer than ${eda.privacy.min_households} households` : `${pct(v, 1)} of them`, note: `${g.name}, had spent ${bands[t.col]!}${what}` };
  };
  const data = useMemo(() => ({ values: [never.bands, exposed.bands], colors: [never.bands.map(() => "#8fb4ec"), exposed.bands.map(() => "#1a55bd")] }), [never, exposed]);
  const money = never.spend.median > 0;
  return (
    <Topic
      id="campaigns"
      title={view.all ? "Campaigns went to the bigger spenders" : `Campaigns went to those who already bought more ${view.low}`}
      text={
        money ? (
          <>
            Before the first campaign, households that later got one had spent a median of <strong>{usd(exposed.spend.median)}</strong>{what}, the others <strong>{usd(never.spend.median)}</strong>.
          </>
        ) : (
          <>
            Before the first campaign, <strong>{pct(exposed.bought)}</strong> of the households that later got one had bought it, and <strong>{pct(never.bought)}</strong> of the others.
          </>
        )
      }
      why="the two groups differed from the start, so comparing them does not show what a campaign does. The scores here are propensity, not uplift."
      table={
        <DataTable
          caption={`What households had spent${what} before the first campaign`}
          captionHidden
          dense
          rows={bands.map((name, i) => ({ name, i }))}
          rowKey={(r) => r.name}
          columns={[{ key: "b", header: "Had spent", cell: (r) => r.name }, ...rows.map((g, k) => ({ key: String(k), header: `${g.name} (${count(g.households)} households)`, align: "right" as const, cell: (r: { i: number }) => (g.bands[r.i] == null ? "withheld" : pct(g.bands[r.i]!, 1)) }))]}
        />
      }
      moreLabel="All thirty campaigns, and when coupons are used"
      more={
        <>
          <div className="wide min-w-0">
            <CampaignTimeline campaigns={eda.campaigns} view={view} />
          </div>
          {view.redemption ? <RedemptionLag redemption={view.redemption} name={view.all ? null : view.low} /> : <p className="panel p-5 text-lg">Too few coupons for {view.low} were used to show when.</p>}
        </>
      }
    >
      <TowerChart
        ground="sky"
        label={`How much households had spent${what} before the first campaign, as shares of two groups. ${cap(rows[1]!.name)}: median ${usd(exposed.spend.median)}. ${cap(rows[0]!.name)}: median ${usd(never.spend.median)}.`}
        rows={rows.map((r) => r.short)}
        cols={bands.map((name, i) => (i === 0 ? "$0" : i === bands.length - 1 ? name.replace(" or more", "+") : `to $${count(edges[i]!)}`))}
        colsTitle={`Had spent${what} before the first campaign`}
        data={data}
        read={read}
        text={(v) => pct(v)}
      />
    </Topic>
  );
}

/** How long after a campaign starts its coupons are used. */
export function RedemptionLag({ redemption, name }: { redemption: EdaDoc["redemption"]; name: string | null }) {
  const { edges, counts, median_days } = redemption;
  const total = counts.reduce<number>((s, c) => s + (c ?? 0), 0);
  const axis = ticks(Math.max(...counts.map((c) => c ?? 0)), 4);
  const top = axis.at(-1)!;
  const bin = (i: number) => (i === counts.length - 1 ? `Day ${edges[i]} or later` : `Days ${edges[i]} to ${edges[i + 1]! - 1}`);
  // whole bins that end by day 28: a slight undercount of the first 30 days
  const month = counts.slice(0, 7).reduce<number>((s, c) => s + (c ?? 0), 0) / total;
  return (
    <Frame
      title={`Most coupons${name ? ` for ${name}` : ""} are used within a month`}
      note={
        <>
          Half of all redemptions come within <strong>{median_days} days</strong> of the campaign&apos;s start, and {pct(month)} within four weeks. Target A looks at the same 30 days.
        </>
      }
      table={
        <DataTable
          caption="Coupon redemptions by days since the campaign started"
          captionHidden
          dense
          rows={counts.map((c, i) => ({ c, i }))}
          rowKey={(r) => String(r.i)}
          columns={[
            { key: "d", header: "After the campaign's start", cell: (r) => bin(r.i) },
            { key: "c", header: "Redemptions", align: "right", cell: (r) => (r.c === null ? "withheld" : count(r.c)) },
          ]}
        />
      }
    >
      <Plot
        label={`Coupon redemptions by days since the campaign started. Half come within ${median_days} days.`}
        height={300}
        n={counts.length}
        yTicks={axis}
        yMax={top}
        yText={count}
        xTicks={edges.flatMap((e, i) => (i % 2 === 0 && i < counts.length ? [{ i: i - 0.5, text: `day ${e}` }] : []))}
        topOf={(i) => counts[i] ?? null}
        read={(i) => ({ value: `${count(counts[i] ?? 0)} redemptions`, note: bin(i), more: `${pct((counts[i] ?? 0) / total)} of all` })}
      >
        {({ inner, high, x, y, active }) => {
          const w = (inner / counts.length) * 0.9;
          const day = (d: number) => x(d / (edges[1]! - edges[0]!) - 0.5);
          return (
            <>
              <rect x={0} y={0} width={day(30)} height={high} fill="var(--accent-gold)" opacity={0.2} />
              <text x={8} y={16} className="fill-foreground text-[13.5px] font-semibold">Target A&apos;s 30 days</text>
              {counts.map((c, i) => (c === null ? null : <Column key={i} x={x(i) - w / 2} w={w} from={y(0)} to={y(c)} fill="var(--target-a)" opacity={active === null || active === i ? 1 : 0.4} />))}
              <line x1={day(median_days)} x2={day(median_days)} y1={24} y2={high} stroke="var(--foreground)" strokeWidth={2} />
              <text x={day(median_days) + 7} y={36} className="fill-foreground text-[13.5px] font-bold" stroke="#ffeec9" strokeWidth={4} paintOrder="stroke">median, day {median_days}</text>
            </>
          );
        }}
      </Plot>
    </Frame>
  );
}
