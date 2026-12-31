"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { BarList } from "@/components/charts/bar-list";
import { Bars3D } from "@/components/charts/bars-3d";
import { Columns } from "@/components/charts/columns";
import { count, pct, usd } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import { Finding } from "@/components/dashboard/finding";
import { ShopNumbers } from "@/components/dashboard/shop-numbers";
import { Choice } from "@/components/ui/choice";
import { ALL, SHORT, viewOf, type View } from "@/lib/eda-view";
import type { EdaDoc } from "@/lib/schemas/export";
import { chosenForCampaigns, coupons, dataset, departments, everyday, habit, hourText, LONG_MONTHS, monthlySales, of100, spenders, together, visitors, week } from "@/lib/story";

const PARTS = [
  ["what", "What do people buy?"],
  ["when", "When do they shop?"],
  ["who", "Who brings the money?"],
  ["offers", "Which coupons get used?"],
  ["next", "Who will buy again?"],
] as const;

/** The EDA as five questions behind one filter: choose a department, and the numbers, titles and charts follow. */
export function EdaDashboard({ eda }: { eda: EdaDoc }) {
  const [department, setDepartment] = useState(ALL);
  const key = useDeferredValue(department); // the control answers at once, the charts right after it
  const view = useMemo(() => viewOf(eda, key), [eda, key]);
  // a second tap on the same department goes back to the whole shop
  const choose = (k: string) => setDepartment((now) => (now === k ? ALL : k));
  return (
    <div className="space-y-12">
      <div className="panel space-y-5 p-5 sm:p-7">
        <dl aria-label="The data" className="flex flex-wrap gap-x-10 gap-y-4">
          {dataset(eda).map((d) => (
            <div key={d.name} className="flex flex-col-reverse">
              <dt>{d.name}</dt>
              <dd className="text-[1.6rem] font-extrabold leading-tight tracking-[-0.025em] [font-stretch:112%]">{d.value}</dd>
            </div>
          ))}
        </dl>
        <nav aria-label="Five questions">
          <ol className="flex flex-wrap gap-x-2.5 gap-y-3 pb-1">
            {PARTS.map(([id, question], i) => (
              <li key={id}>
                <a href={`#${id}`} className="key key-plain min-h-11 px-3.5 text-[0.9375rem]">{i + 1}. {question}</a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <DepartmentBar eda={eda} value={department} onChange={setDepartment} />

      <Part id="what" number={1}>
        <ShopNumbers view={view} />
        <Departments eda={eda} view={view} onChoose={choose} />
        <Together view={view} />
      </Part>
      <Part id="when" number={2}>
        <Week view={view} />
        <Months eda={eda} view={view} />
      </Part>
      <Part id="who" number={3}>
        <Best view={view} />
      </Part>
      <Part id="offers" number={4} note="This part is always about the whole shop.">
        <Coupons eda={eda} />
      </Part>
      <Part id="next" number={5}>
        <Habit eda={eda} view={view} />
        <Everyday eda={eda} view={view} />
      </Part>
    </div>
  );
}

function Part({ id, number, note, children }: { id: (typeof PARTS)[number][0]; number: number; note?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 space-y-5 lg:scroll-mt-6">
      <div className="flex items-center gap-4 xl:pr-[min(24rem,38%)]">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground text-xl font-extrabold text-white">{number}</span>
        <div>
          <h2 id={`${id}-title`} className="text-[1.9rem] font-extrabold tracking-[-0.025em] sm:text-[2.6rem]">{PARTS.find(([p]) => p === id)![1]}</h2>
          {note ? <p className="text-muted-foreground">{note}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Which products: the filter travels along at the top of the window. */
function DepartmentBar({ eda, value, onChange }: { eda: EdaDoc; value: string; onChange: (key: string) => void }) {
  const options = [ALL, ...eda.filters];
  const step = (by: number) => onChange(options[(options.indexOf(value) + by + options.length) % options.length]!);
  return (
    <div className="pointer-events-none sticky top-20 z-20 flex justify-center sm:justify-end lg:top-4 xl:-mb-15">
      <div role="group" aria-label="Choose a department for the charts" className="on-dark pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-foreground p-2 text-white shadow-[0_14px_30px_-12px_rgb(10_16_64/0.6)]">
        <button type="button" className="key size-11 shrink-0 rounded-full!" aria-label="Previous department" onClick={() => step(-1)}>
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <label className="relative flex min-w-0 items-center">
          <span className="sr-only">Department</span>
          <select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-[13rem] min-w-0 cursor-pointer appearance-none truncate rounded-full bg-transparent pl-3 pr-9 text-lg font-bold hover:bg-white/10 [&>option]:bg-foreground">
            {options.map((k) => (
              <option key={k} value={k}>{k === ALL ? "Whole shop" : SHORT[k]}</option>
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

function Departments({ eda, view, onChoose }: { eda: EdaDoc; view: View; onChoose: (key: string) => void }) {
  const [measure, setMeasure] = useState<"sales" | "own">("sales");
  const d = useMemo(() => departments(eda, measure, view.key), [eda, measure, view.key]);
  const own = pct(view.totals.own);
  const title =
    measure === "sales" ? `${view.all ? "Groceries bring" : `${view.name}:`} ${pct(d.share)} of all sales` : view.all ? `Our own brand makes ${own} of all sales` : `${view.name}: ${own} of it is our own brand`;
  return (
    <Finding
      id="departments"
      inPart
      title={title}
      text={measure === "sales" ? "The ten main departments: sales in two years, in million dollars." : "How much of each department is our own brand. All fuel counts as own brand."}
      controls={<Choice label="Show" hideLabel value={measure} onChange={setMeasure} options={[{ value: "sales", label: "Sales" }, { value: "own", label: "Own-brand share" }]} />}
      todo={`grow our own brand in ${SHORT[d.second.key]}. It is the second biggest department, but only ${pct(d.second.own_brand_share)} is our own brand.`}
    >
      <Bars3D slant ground="mint" label={title} data={d.columns} onPick={(i) => onChoose(d.keys[i]!)} hint="Drag to turn it. Tap a tower to choose its department." />
    </Finding>
  );
}

function Together({ view }: { view: View }) {
  const { first, bars } = useMemo(() => together(view), [view]);
  return (
    <Finding
      id="together"
      inPart
      title={first ? `${first.a} and ${first.b.toLowerCase()} go together` : `${view.name}: mostly bought alone`}
      text={first ? `Of 100 baskets with ${first.a.toLowerCase()}, ${Math.round(first.share * 100)} also have ${first.b.toLowerCase()}. In all baskets it is only ${Math.max(1, Math.round(first.usual * 100))} of 100.` : "We found no product that is often in the same basket."}
      todo={first ? "put these products next to each other, or in one offer." : undefined}
    >
      {first ? <BarList data={bars} valueFormat="pct0" tone="a" code={false} /> : null}
    </Finding>
  );
}

const ON_PLATE = Array.from({ length: 24 }, (_, h) => (h % 6 === 0 || h === 23 ? hourText(h) : ""));
function Week({ view }: { view: View }) {
  const [measure, setMeasure] = useState<"sales" | "trips">("sales");
  const w = useMemo(() => week(view, measure), [view, measure]);
  const say = (v: number) => (measure === "sales" ? usd(v) : `${v >= 10 ? count(v) : v.toFixed(1)} trips`);
  const data = useMemo(() => ({ values: w.values }), [w]);
  return (
    <Finding
      id="week"
      inPart
      title={`${view.all ? "The busiest time" : `${view.name}, the busiest time`}: ${w.when}`}
      text={`An average week. Each tower is one hour of one day. The highest one: ${say(w.best)}. We worked out the weekdays from the holidays in the data.`}
      controls={<Choice label="Show" hideLabel value={measure} onChange={setMeasure} options={[{ value: "sales", label: "Sales" }, { value: "trips", label: "Shopping trips" }]} />}
      todo="have enough staff and full shelves at this time."
    >
      <TowerChart
        ground="sky"
        label={`${measure === "sales" ? "Sales" : "Shopping trips"} for every hour of an average week, ${view.low}. The highest is ${w.when}: ${say(w.best)}.`}
        rows={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
        cols={ON_PLATE}
        data={data}
        read={({ row, col }) => ({ value: w.values[row]![col] == null ? "Too few shoppers to show" : say(w.values[row]![col]!), note: w.say(row, col) })}
        text={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v < 10 ? v.toFixed(1) : String(Math.round(v)))}
      />
    </Finding>
  );
}

function Months({ eda, view }: { eda: EdaDoc; view: View }) {
  const data = useMemo(() => monthlySales(eda, view), [eda, view]);
  const best = LONG_MONTHS[data.findIndex((m) => m.main)]!;
  return (
    <Finding id="months" inPart title={`${view.all ? "The best month" : `${view.name}, the best month`}: ${best}`} text="Sales in each month of the full year, in thousand dollars." todo={`have the big campaign ready before ${best}.`}>
      <Columns label="Sales by month in thousand dollars" data={data} />
    </Finding>
  );
}

function Best({ view }: { view: View }) {
  const [by, setBy] = useState<"spend" | "visits">("spend");
  const [money, trips] = useMemo(() => [spenders(view), visitors(view)], [view]);
  const sales = view.all ? "sales" : `${view.low} sales`;
  return (
    <Finding
      id="spenders"
      inPart
      title={by === "spend" ? `The top 10% of households bring ${pct(money.top)} of ${sales}` : `Those who come most often bring ${pct(trips.top)} of ${sales}`}
      text={by === "spend" ? `Each tower is 10% of the households, about ${count(money.people)}, sorted by what they spend. The lower half together brings only ${pct(money.half)}.` : `Five equal groups, sorted by how often they come. Those who come least bring only ${pct(trips.last)}.`}
      controls={<Choice label="Sort households by" hideLabel value={by} onChange={setBy} options={[{ value: "spend", label: "By spending" }, { value: "visits", label: "By visits" }]} />}
      todo={by === "spend" ? "keep the best customers happy. Losing one of them costs the most." : "reward regular visits. A regular customer brings the most."}
    >
      <Bars3D key={by} ground="salmon" label={`Share of ${sales}`} data={by === "spend" ? money.columns : trips.columns} />
    </Finding>
  );
}

function Coupons({ eda }: { eda: EdaDoc }) {
  const [mail, picked] = [coupons(eda), chosenForCampaigns(eda)];
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Finding id="coupons" inPart title="Personal coupons are used twice as often" text={`Out of 100 campaign mailings, how many led to a used coupon: ${Math.round(mail.personal * 100)} against ${Math.round(mail.same * 100)}.`} todo="base coupons on what each shopper buys.">
        <Columns label="Mailings with a coupon used" data={mail.columns} />
      </Finding>
      <Finding id="picked" inPart title="Campaigns went to the big spenders" text="What a typical household had spent before the first campaign." todoLabel="Good to know:" todo="the two groups were different from the start. So we cannot say that the campaign made them spend more.">
        <Columns label="Typical spending before the first campaign" data={picked.columns} />
      </Finding>
    </div>
  );
}

function Habit({ eda, view }: { eda: EdaDoc; view: View }) {
  const h = useMemo(() => habit(eda, view), [eda, view]);
  return (
    <Finding
      id="habit"
      inPart
      title={`${h.own && !view.all ? `${view.name}: bought` : "Bought"} last week? ${of100(h.columns[0]!.value)} buy again`}
      text={`${h.own ? "" : `${view.name} has too few offers, so this is the whole shop. `}How many bought our own brand within 30 days of an offer, by when they last bought it.`}
      todo={`send the offer soon after a purchase. ${h.columns[2]!.value < h.columns[1]!.value * 0.7 ? "After a month the chance is much lower." : "Later the chance gets lower."} This habit is what our model learns.`}
    >
      <Bars3D ground="lilac" label="Share that bought the own brand within 30 days of an offer, by last purchase" data={h.columns} />
    </Finding>
  );
}

function Everyday({ eda, view }: { eda: EdaDoc; view: View }) {
  const t = useMemo(() => everyday(eda, view), [eda, view]);
  return (
    <Finding
      id="everyday"
      inPart
      title={`Bought most after an offer: ${t.first[0]!.toLowerCase()}, ${t.first[1]!.toLowerCase()} and ${t.first[2]!.toLowerCase()}`}
      text={`${t.own || view.all ? "" : `${view.name} has too few products here, so this is the whole shop. `}Of 100 offers, how many ended in a purchase of our own brand within 30 days.`}
      todoLabel="Good to know:"
      todo="many people buy these products anyway. Only a test with a control group shows what the coupon adds."
    >
      <BarList data={t.bars} valueFormat="pct0" tone="a" code={false} />
    </Finding>
  );
}
