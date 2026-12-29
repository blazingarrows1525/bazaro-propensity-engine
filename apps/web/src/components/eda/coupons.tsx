"use client";

import { useMemo } from "react";
import type { Reading } from "@/components/charts/plot";
import { count, pct } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { Finding } from "@/components/dashboard/finding";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { TYPES } from "./campaigns";
import { of100 } from "./kpis";
import type { View } from "./view";

type Cell = { mailings: number; used: number | null };
const GROUPS = ["Everyone", "Smaller spenders", "Bigger spenders"] as const;
const rate = (c: Cell) => (c.used === null ? null : c.used / c.mailings);

/** Which campaigns get their coupons used. Campaigns are mailed for the whole store, so no department changes this. */
export function CouponResponse({ eda, view }: { eda: EdaDoc; view: View }) {
  const { types } = eda.coupons;
  const rows = useMemo(() => types.map((t) => ({ type: t.type, name: TYPES[t.type].name, campaigns: t.campaigns, cells: [t, t.smaller, t.bigger] as Cell[] })), [types]);
  const data = useMemo(() => {
    const values = rows.map((r) => r.cells.map(rate));
    return { values, colors: rows.map((r) => r.cells.map(() => TYPES[r.type].color)), marks: values.map((r) => r.map((v) => (v === null ? null : pct(v)))) };
  }, [rows]);
  const best = [...types].sort((a, b) => rate(b)! - rate(a)!)[0]!;
  const others = types.filter((t) => t !== best);
  const [mailed, used] = [others.reduce((s, t) => s + t.mailings, 0), others.reduce((s, t) => s + (t.used ?? 0), 0)];
  const read = (t: Tower): Reading => {
    const r = rows[t.row]!;
    const c = r.cells[t.col]!;
    const note = `${r.name}, ${GROUPS[t.col]!.toLowerCase()}`;
    return c.used === null ? { value: "Too few to show", note } : { value: `${pct(rate(c)!, 1)} used a coupon`, note, more: `${count(c.used)} of ${count(c.mailings)} mailings` };
  };
  return (
    <Finding
      id="coupons"
      room
      title={`${TYPES[best.type].name} campaigns get the most coupons used: ${of100(best.used!, best.mailings)}`}
      text={
        <>
          The other types get <strong>{of100(used, mailed)}</strong>. Type A also leads among households that spent little before the first campaign.
          {view.all ? null : " Campaigns are mailed for the whole store, so this chart does not follow the department."}
        </>
      }
      whyLabel="Read with care:"
      why="each type went to different households with different offers. This shows who used coupons, not that one type works better. Only a test group can show that."
      table={
        <DataTable
          caption="Mailings with a coupon used, by campaign type"
          captionHidden
          dense
          rows={rows}
          rowKey={(r) => r.type}
          columns={[
            { key: "t", header: "Campaign type", cell: (r) => `${r.name}, ${r.campaigns} campaigns` },
            ...GROUPS.map((g, i) => ({ key: g, header: g, align: "right" as const, cell: (r: (typeof rows)[number]) => (r.cells[i]!.used === null ? "withheld" : `${pct(rate(r.cells[i]!)!, 1)} (${count(r.cells[i]!.used!)} of ${count(r.cells[i]!.mailings)})`) })),
          ]}
        />
      }
    >
      <TowerChart
        low
        ground="mint"
        label={`Mailings with a coupon used, by campaign type. ${rows.map((r) => `${r.name}: ${pct(rate(r.cells[0]!)!, 1)}`).join(". ")}.`}
        rows={rows.map((r) => r.name)}
        cols={GROUPS}
        colsTitle="By what they had spent before the first campaign"
        data={data}
        read={read}
        text={(v) => pct(v)}
      />
    </Finding>
  );
}
