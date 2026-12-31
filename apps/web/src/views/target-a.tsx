/**
 * The full coupon model page (Target A of the brief), rendered only when BAZARO_DATA_PUBLICATION is "full". In
 * withheld builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import { Check, X } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { Bars3D } from "@/components/charts/bars-3d";
import { Columns } from "@/components/charts/columns";
import { count } from "@/components/charts/scale";
import { Finding } from "@/components/dashboard/finding";
import { PageHeader } from "@/components/dashboard/layout";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { TryIt } from "@/components/scoring/try-it";
import { features, planner, targetA } from "@/lib/data";
import { PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import { drivers, fans, goals, models, of100, tenths } from "@/lib/story";

export default function TargetAView() {
  const list = tenths(targetA);
  const reachedGoals = goals(targetA);
  const known = fans(planner);
  const race = models(targetA);
  const all = reachedGoals.every((g) => g.met);
  return (
    <div className="space-y-6">
      <PageHeader title="Coupon model" ground="sky" cast={["milk", "cheese", "bread"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="Who will buy our own brand in the next 30 days? The model gives every household a chance and puts the best ones first." />

      <Finding id="ranking" title={`The best 10% of the list holds ${list[0]!.text} of 100 purchases`} text={`We tested the list on ${count(targetA.split.test.n)} later offers. Each tower is a tenth of the list. It shows how many of 100 purchases are in it.`} todo="start at the top of the list. The lower half brings almost nothing.">
        <Bars3D ground="sky" label="Of 100 purchases, how many are in each tenth of the list" data={list} />
      </Finding>

      <section id="goals" aria-labelledby="goals-title" className="panel space-y-6 p-5 sm:p-7">
        <h2 id="goals-title" className="text-[1.6rem] font-extrabold leading-[1.1] tracking-[-0.022em] sm:text-[2rem]">{all ? "All three goals are reached" : "Not every goal is reached"}</h2>
        <dl className="grid gap-x-8 gap-y-7 md:grid-cols-3">
          {reachedGoals.map((g) => (
            <div key={g.name} data-goal className="flex flex-col gap-1">
              <dt className="text-lg font-bold">{g.name}</dt>
              <dd className="text-lg"><strong className="block text-[2.3rem] font-extrabold leading-tight tracking-[-0.03em] text-target-a [font-stretch:112%]">{g.value}</strong> {g.text}</dd>
              <dd className="mt-2 inline-flex items-center gap-1.5 font-semibold">
                {g.met ? <Check aria-hidden strokeWidth={3} className="size-4.5 text-success" /> : <X aria-hidden strokeWidth={3} className="size-4.5 text-danger" />}
                {g.goal}, {g.met ? "reached" : "not reached"}
              </dd>
              <dd className="text-[0.9375rem] text-muted-foreground">{g.technical}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Finding id="models" title="With a model we find six times as many purchases" text="Of 100 purchases, how many are in the best 10% of the list?" todoLabel="Why LightGBM:" todo={`the simple model is almost as good. But the chances from LightGBM are more honest: ${race.error.toFixed(1)} points off instead of ${race.simpleError.toFixed(1)}.`}>
        <div className="mx-auto max-w-3xl"><Columns label="Of 100 purchases, how many are in the best 10% of the list" data={race.columns} /></div>
      </Finding>

      <div className="grid gap-6 xl:grid-cols-2">
        <Finding id="drivers" title="Habit counts most" text={`The model (LightGBM) looks at ${features.target_a.length} facts. These five count most.`}>
          <BarList data={drivers(targetA)} valueFormat="pct0" tone="a" code={false} />
        </Finding>
        <Finding id="fans" title="It mostly finds people who already buy it" text={`${of100(known.share)} purchases come from households that bought it before. So many of 100 offers ended in a purchase:`} todo="remind the fans. Winning new customers needs a different offer.">
          <Columns label="Offers that ended in a purchase" data={known.columns} />
        </Finding>
      </div>

      {PUBLIC_DEPLOYMENT ? null : <TryIt typical={features.demo_vectors.target_a.values} average={planner.totals.base_rate} />}
    </div>
  );
}
