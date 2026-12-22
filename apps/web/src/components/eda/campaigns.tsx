"use client";

import { useState, type PointerEvent } from "react";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { cn } from "@/lib/utils";
import { Frame } from "./frame";
import { Bubble, Column, Plot, useReader, useWidth, type Reading } from "@/components/charts/plot";
import { count, dateOf, monthName, pct, ticks, usd } from "@/components/charts/scale";

// checked for colour blindness as a set of three (dataviz palette validator, 2026-12-22)
const TYPES = {
  TypeA: { name: "Type A", color: "#1a5fd0" },
  TypeB: { name: "Type B", color: "#e0521f" },
  TypeC: { name: "Type C", color: "#12968a" },
} as const;
type Type = keyof typeof TYPES;
const ROW = 17;
const [FROM, TO] = [215, 725];

/** All thirty campaigns on one time line. */
export function CampaignTimeline({ campaigns }: { campaigns: EdaDoc["campaigns"] }) {
  const [shown, setShown] = useState<Type | null>(null);
  const [ref, width] = useWidth<HTMLDivElement>();
  const x = (day: number) => ((day - FROM) / (TO - FROM)) * width;
  const read = (i: number): Reading => {
    const c = campaigns[i]!;
    return { value: `${count(c.households)} households`, note: `${TYPES[c.type as Type].name}, ${dateOf(c.start).text} to ${dateOf(c.end).text}`, more: `${c.end - c.start + 1} days` };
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
      note="No campaign ran in the first 32 weeks. After that they overlap, and three big Type A campaigns reached over 1,000 households each. The thicker the bar, the more households."
      meaning="a household can be in several campaigns at once, so a purchase cannot be credited to one of them."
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

/** Spend before any campaign, for households that later got one and those that never did. */
export function SelectionBias({ exposure }: { exposure: EdaDoc["exposure"] }) {
  const groups = [
    { key: "exposed", name: "Later got a campaign", ...exposure.exposed },
    { key: "never", name: "Never got one", ...exposure.never },
  ];
  const at = (v: number) => `${(v / 2400) * 100}%`;
  return (
    <Frame
      title="Campaigns went to the bigger spenders"
      note={
        <>
          Before any campaign had started, households that later got one had already spent a median of <strong>{usd(exposure.exposed.spend.median)}</strong>, against <strong>{usd(exposure.never.spend.median)}</strong> for the rest.
        </>
      }
      meaning="the two groups differed from the start, so comparing them does not measure what a campaign does."
      table={
        <DataTable
          caption="Spend per household before the first campaign"
          captionHidden
          dense
          rows={groups}
          rowKey={(g) => g.key}
          columns={[
            { key: "g", header: "Households that", cell: (g) => `${g.name} (${count(g.households)})` },
            ...(["p10", "p25", "median", "p75", "p90"] as const).map((q) => ({ key: q, header: q === "median" ? "Median" : `${q.slice(1)}% spent under`, align: "right" as const, cell: (g: (typeof groups)[number]) => usd(g.spend[q]) })),
            { key: "o", header: "Own-brand share", align: "right", cell: (g) => pct(g.own_brand_share, 1) },
          ]}
        />
      }
    >
      <div className="space-y-6">
        {groups.map((g) => (
          <div key={g.key}>
            <p className="font-semibold">
              {g.name}: median {usd(g.spend.median)} <span className="font-normal text-muted-foreground">({count(g.households)} households)</span>
            </p>
            <div aria-hidden className="relative mt-2 h-14">
              <span className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-baseline" style={{ left: at(g.spend.p10), width: at(g.spend.p90 - g.spend.p10) }} />
              <span className={cn("absolute inset-y-1 rounded-lg", g.key === "exposed" ? "bg-target-a" : "bg-[#8fb4ec]")} style={{ left: at(g.spend.p25), width: at(g.spend.p75 - g.spend.p25) }} />
              <span className="absolute -inset-y-0.5 w-1.5 -translate-x-1/2 rounded bg-foreground ring-2 ring-surface" style={{ left: at(g.spend.median) }} />
            </div>
          </div>
        ))}
        <p className="text-muted-foreground">The dark mark is the median, the wide bar the middle half of households, and the thin line the middle 80%.</p>
        <p className="rounded-xl bg-surface-sunken px-4 py-3">
          Their own-brand share is almost the same: {pct(exposure.exposed.own_brand_share, 1)} with campaigns and {pct(exposure.never.own_brand_share, 1)} without. Even that gap cannot be credited to campaigns.
        </p>
      </div>
    </Frame>
  );
}

/** How long after a campaign starts its coupons are used. */
export function RedemptionLag({ redemption }: { redemption: EdaDoc["redemption"] }) {
  const { edges, counts, median_days } = redemption;
  const total = counts.reduce<number>((s, c) => s + (c ?? 0), 0);
  const axis = ticks(Math.max(...counts.map((c) => c ?? 0)), 4);
  const top = axis.at(-1)!;
  const bin = (i: number) => (i === counts.length - 1 ? `Day ${edges[i]} or later` : `Days ${edges[i]} to ${edges[i + 1]! - 1}`);
  // whole bins that end by day 28: a slight undercount of the first 30 days
  const month = counts.slice(0, 7).reduce<number>((s, c) => s + (c ?? 0), 0) / total;
  return (
    <Frame
      title="Most coupons are used within a month"
      note={
        <>
          Half of all redemptions come within <strong>{median_days} days</strong> of the campaign&apos;s start, and {pct(month)} within four weeks.
        </>
      }
      meaning="this supports the 30-day outcome window of Target A."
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
