"use client";

import { useMemo } from "react";
import type { Reading } from "@/components/charts/plot";
import { count, pct } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { Frame } from "./frame";
import { CategoryExplorer } from "./products";
import { Ranked } from "./ranked";
import { Topic } from "./topic";
import type { View } from "./view";

const ROW_NAMES = { never: "Never", "91+": "Over 90 days ago", "31-90": "31 to 90 days ago", "1-30": "Last 30 days" } as Record<string, string>;
const STRENGTH = { "0-10": "under 10%", "10-25": "10 to 25%", "25-50": "25 to 50%", "50+": "over half" } as Record<string, string>;

/** The strongest single signal: how recently the household last bought the category's own brand. */
function HistoryBands({ history, training }: { history: { key: string; name: string; rate: number | null; n: number }[]; training: EdaDoc["training"] }) {
  const known = history.filter((h) => h.rate !== null);
  const [first, last] = [known[0]!, known.at(-1)!];
  const say = (v: number) => pct(v, v < 0.1 ? 1 : 0);
  return (
    <Frame
      title="The more recent the last purchase, the likelier the next"
      note={
        <>
          From {say(first.rate!)} ({first.name.toLowerCase()}) to <strong>{say(last.rate!)}</strong> ({last.name.toLowerCase()}). The dark tick is the average, {pct(training.base_rate, 1)}, over {count(training.rows)} training offers.
        </>
      }
      table={
        <DataTable
          caption="Own-brand purchase rate by when the household last bought it"
          captionHidden
          dense
          rows={history}
          rowKey={(h) => h.key}
          columns={[
            { key: "n", header: "Last own-brand purchase", cell: (h) => h.name },
            { key: "r", header: "Bought within 30 days", align: "right", cell: (h) => (h.rate === null ? "too few offers" : pct(h.rate, 1)) },
            { key: "o", header: "Offers", align: "right", cell: (h) => count(h.n) },
          ]}
        />
      }
    >
      <Ranked rows={history.map((h) => ({ key: h.key, name: h.name, value: h.rate, beside: training.base_rate }))} max={Math.max(...known.map((h) => h.rate!)) * 1.05} text={say} narrow="too few" />
    </Frame>
  );
}

const BACK = [3, 2, 1, 0]; // the most recent buyers at the back, where their tall towers hide nobody

/** Habit and category together: the rate of Target A by both. */
export function Signals({ view, eda }: { view: View; eda: EdaDoc }) {
  // a department without offers in the training data has no pattern of its own: the whole store's is shown, and said so
  const own = view.signals;
  const { rows, columns } = eda.habit_grid;
  const { training, history, habit } = own ?? { training: { ...eda.training, categories: eda.categories.length }, history: eda.history, habit: eda.habit_grid };
  const known = habit.rate.flat().filter((v) => v !== null);
  const [low, high] = [Math.min(...known), Math.max(...known)];
  const digits = (v: number) => (v < 0.1 ? 1 : 0);
  const read = (t: Tower): Reading => {
    const [r, c] = [BACK[t.row]!, t.col];
    const v = habit.rate[r]![c]!;
    const note = `${ROW_NAMES[rows[r]!]}, own brand ${STRENGTH[columns[c]!]} of the category`;
    return v === null ? { value: `Fewer than ${eda.privacy.min_offers} offers`, note } : { value: `${pct(v, 1)} bought it`, note, more: `${count(habit.n[r]![c]!)} offers, ${(v / training.base_rate).toFixed(1)} times the average` };
  };
  const data = useMemo(() => ({ values: BACK.map((r) => habit.rate[r]!), level: { at: training.base_rate, text: `average ${pct(training.base_rate, 1)}` } }), [habit, training.base_rate]);
  return (
    <Topic
      id="signals"
      title={`Habit decides: from ${pct(low, digits(low))} to ${pct(high, digits(high))}`}
      text={
        own ? (
          <>
            How many bought the category&apos;s own brand within 30 days of an offer{view.all ? "" : ` in ${view.low}`}. The average is <strong>{pct(training.base_rate, 1)}</strong>; the towers show who is above it.
          </>
        ) : (
          <>
            <strong>{view.name} has no offers in the training data</strong>, so this is the whole store. The average is {pct(training.base_rate, 1)}.
          </>
        )
      }
      why="this is what Target A predicts, and habit is its strongest signal. The category adds to it, so the model uses both."
      table={
        <DataTable
          caption="Own-brand purchase rate by habit and category"
          captionHidden
          dense
          rows={BACK.map((i) => ({ i }))}
          rowKey={(r) => String(r.i)}
          columns={[
            { key: "r", header: "Last bought own brand", cell: (r) => ROW_NAMES[rows[r.i]!] },
            ...columns.map((c, k) => ({ key: c, header: `Own brand ${STRENGTH[c]} of category sales`, align: "right" as const, cell: (r: { i: number }) => (habit.rate[r.i]![k] == null ? "too few" : `${pct(habit.rate[r.i]![k]!, 1)} (${count(habit.n[r.i]![k]!)} offers)`) })),
          ]}
        />
      }
      moreLabel="The last purchase in more detail, and every category"
      more={
        <>
          <div className="wide min-w-0">
            <HistoryBands history={eda.history.map((h, i) => ({ ...h, rate: history[i]!.rate, n: history[i]!.n }))} training={training} />
          </div>
          <div className="wide min-w-0">
            <CategoryExplorer key={own ? view.key : "ALL"} categories={own && !view.all ? eda.categories.filter((c) => c.department === view.key) : eda.categories} history={eda.history} name={own && !view.all ? view.low : null} />
          </div>
        </>
      }
    >
      <TowerChart
        ground="mint"
        label={`Share of offers that ended in an own-brand purchase, by when the household last bought the own brand and by how strong it is in the category. From ${pct(low, 1)} to ${pct(high, 1)}, on average ${pct(training.base_rate, 1)}.`}
        rows={BACK.map((r) => ROW_NAMES[rows[r]!]!)}
        cols={columns.map((c) => STRENGTH[c]!)}
        rowsTitle="Last bought own brand"
        colsTitle="Own brand's share of the category"
        data={data}
        read={read}
        text={(v) => pct(v, digits(v))}
      />
    </Topic>
  );
}
