/**
 * The full overview, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld builds next.config.ts
 * aliases this module to views/withheld.tsx, so the chart code it imports never enters the public build (F-11).
 */
import { ArrowRight, Calculator, ChartScatter, Gauge, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { ValueTowers } from "@/components/charts/value-towers";
import { Goals } from "@/components/dashboard/goals";
import { PageHeader, Panel, Period, Section } from "@/components/dashboard/layout";
import { PriceShelf } from "@/components/dashboard/price-shelf";
import { kpisOf } from "@/components/eda/kpis";
import { ALL, viewOf } from "@/components/eda/view";
import { Tenths } from "@/components/model/tenths";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { buttonClass } from "@/components/ui/button-class";
import { Slab } from "@/components/ui/tilt";
import { eda, exportIndex, headlineA, headlineB, planner, targetA, targetB } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { fmtDecimal, fmtPct, fmtRatio, fmtTimestamp } from "@/lib/format";

/** the eight of the twelve KPIs that say how the shop is doing; the rest are with the shopping data */
const SHOP = ["Sales", "Growth", "Average basket", "Active households", "Trips a week", "Own-brand share", "Discounts", "Coupon response"];
const ROW = "grid gap-x-10 gap-y-6 @4xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]";

export default function OverviewView() {
  const [a, b, goal] = [headlineA(), headlineB(), targetA.brief_targets];
  const ceiling = 1 / (a.base_rate ?? 1);
  const joined = targetB.behaviour_check.join_rate_by_programme_spend_quartile ?? {};
  const quarters = Object.keys(joined);
  const shop = kpisOf(eda, viewOf(eda, ALL)).flatMap((s) => s.kpis).filter((k) => SHOP.includes(k.name));
  const rooms = [
    { href: "/app/data-exploration", Icon: ChartScatter, name: "Shopping data", figure: `${(eda.totals.lines / 1e6).toFixed(1)}M`, text: "receipt lines to turn, tap and filter by department", ground: "bg-mint", edge: "[--edge:#4fae80]" },
    { href: "/app/campaign-planner", Icon: SlidersHorizontal, name: "Plan a campaign", figure: fmtPct(planner.curve[9]!.share_of_purchases, 0), text: "of purchases sit in the top tenth of the list. Slide it, then price it", ground: "bg-sky", edge: "[--edge:#5f97d6]" },
    { href: "/app/scoring", Icon: Calculator, name: "Try a score", figure: "Live", text: "send the model your own numbers and watch the needle", ground: "bg-salmon", edge: "[--edge:#d0694c]" },
    { href: "/app/explainability", Icon: Gauge, name: "What drives a score", figure: fmtPct(targetA.shap_top[0]!.share, 0), text: "of the score rests on one thing: own-brand items bought in the category so far", ground: "bg-lilac", edge: "[--edge:#8773d8]" },
  ];
  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="Workspace"
        title="Overview"
        description="Two models, kept apart. One learned from real shopping, the other from a simulated membership programme."
        meta={
          <>
            <Period>Export generated {fmtTimestamp(exportIndex.meta.generated_at)}</Period>
            <span>
              Models: Target A v{exportIndex.models.target_a?.version ?? "—"}, Target B v{exportIndex.models.target_b?.version ?? "—"} (artifact manifest)
            </span>
          </>
        }
      />

      <section aria-labelledby="shop" className="@container rounded-[1.75rem] bg-sky p-4 pb-8 sm:p-7 sm:pb-9">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-x-5 gap-y-3 px-1.5 sm:px-2.5">
          <div className="min-w-0 grow basis-72 space-y-1.5">
            <p className="font-semibold">Two years of receipts</p>
            <h2 id="shop" className="text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:text-[2.6rem]">The shop in numbers</h2>
          </div>
          <ProvenanceBadge kind="real" detail="dunnhumby" />
        </div>
        <PriceShelf kpis={shop} />
        <Link href="/app/data-exploration#numbers" className={buttonClass("secondary", "md", "ml-1.5 mt-8 sm:ml-2.5")}>
          All twelve, for every department <ArrowRight aria-hidden className="nudge size-4.5" />
        </Link>
      </section>

      <section aria-labelledby="own-brand" className="@container">
        <Panel tone="a" className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
            <div className="min-w-0 grow basis-72 space-y-1.5">
              <p className="font-semibold">Target A, premium trade-up</p>
              <h2 id="own-brand" className="text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:text-[2.6rem]">The top tenth buys the own brand {fmtRatio(a.top_decile_lift, 1)} as often</h2>
            </div>
            <ProvenanceBadge kind="real" detail="dunnhumby" />
          </div>
          <div className={ROW}>
            <div className="-mx-5 sm:mx-0">
              <Tenths deciles={targetA.deciles} base={a.base_rate ?? 0} low choice={false} />
            </div>
            <div className="flex flex-col gap-6">
              <p className="text-pretty sm:text-lg">{targetA.definition.question} The model ranks the offers; each tower is a tenth of that list.</p>
              <Goals
                compact
                tone="a"
                goals={[
                  { label: "PR-AUC ÷ base rate", definition: DEFS.prAucRatio, value: fmtRatio(a.pr_auc_over_base_rate), share: (a.pr_auc_over_base_rate ?? 0) / ceiling, goal: { share: goal.pr_auc_over_base_rate / ceiling, text: `≥ ${goal.pr_auc_over_base_rate}×`, met: (a.pr_auc_over_base_rate ?? 0) >= goal.pr_auc_over_base_rate } },
                  { label: "Top-decile lift", definition: DEFS.lift, value: fmtRatio(a.top_decile_lift), share: (a.top_decile_lift ?? 0) / 10, goal: { share: goal.top_decile_lift / 10, text: `≥ ${goal.top_decile_lift}×`, met: (a.top_decile_lift ?? 0) >= goal.top_decile_lift } },
                  { label: "ECE", definition: DEFS.ece, value: fmtDecimal(a.ece), share: (a.ece ?? 0) / (goal.ece * 2), goal: { share: 0.5, text: `≤ ${goal.ece}`, met: (a.ece ?? 1) <= goal.ece } },
                ]}
              />
              <Link href="/app/target-a" className={buttonClass("primary", "md", "mt-auto self-start")}>
                Open the own-brand model <ArrowRight aria-hidden className="nudge size-4.5" />
              </Link>
            </div>
          </div>
        </Panel>
      </section>

      <section aria-labelledby="membership" className="@container">
        <Panel tone="b" className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
            <div className="min-w-0 grow basis-72 space-y-1.5">
              <p className="font-semibold">Target B, membership signup</p>
              <h2 id="membership" className="text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:text-[2.6rem]">Simulated members are the heavy shoppers</h2>
            </div>
            <ProvenanceBadge kind="synthetic" />
          </div>
          <SyntheticBanner compact>
            Simulated membership events on real households. These metrics show the pipeline learns the simulation, not real signup behaviour.
          </SyntheticBanner>
          <div className={ROW}>
            <div className="-mx-5 sm:mx-0">
              <ValueTowers
                low
                striped
                ground="rose"
                label={`Share of households that joined the simulated programme, by quarter of spend: ${quarters.map((q) => `${q} ${fmtPct(joined[q], 0)}`).join(", ")}.`}
                rows={[""]}
                cols={["lowest spend", "second", "third", "highest spend"]}
                values={[quarters.map((q) => joined[q] ?? null)]}
                unit="pct0"
                notes={[["lowest", "second", "third", "highest"].map((q) => `joined, ${q} quarter by spend`)]}
                more={[quarters.map(() => "SYNTHETIC")]}
              />
            </div>
            <div className="flex flex-col gap-6">
              <p className="text-pretty sm:text-lg">Will a household join Bazaro Plus within 90 days? No real programme exists, so we made one up.</p>
              <Goals
                compact
                tone="b"
                goals={[
                  { label: "PR-AUC ÷ base rate", definition: DEFS.prAucRatio, value: fmtRatio(b.test.pr_auc_over_base_rate), share: (b.test.pr_auc_over_base_rate ?? 0) * (b.test.base_rate ?? 0), note: "SYNTHETIC labels" },
                  { label: "Top-decile lift", definition: DEFS.lift, value: fmtRatio(b.test.top_decile_lift), share: (b.test.top_decile_lift ?? 0) / 10, note: "SYNTHETIC labels" },
                  { label: "ECE", definition: DEFS.ece, value: fmtDecimal(b.test.ece), share: (b.test.ece ?? 0) / 0.04, note: "SYNTHETIC labels, lower is better" },
                ]}
              />
              <Link href="/app/target-b" className={buttonClass("secondary", "md", "mt-auto self-start")}>
                Open the membership model <ArrowRight aria-hidden className="nudge size-4.5" />
              </Link>
            </div>
          </div>
        </Panel>
      </section>

      <Section id="rooms" title="Things to try">
        <div className="@container">
          <ul className="grid gap-x-6 gap-y-8 @xl:grid-cols-2 @6xl:grid-cols-4">
            {rooms.map((r) => (
              <li key={r.href}>
                <Slab className={`${r.ground} ${r.edge} flex h-full flex-col gap-3 p-6`}>
                  <r.Icon aria-hidden className="size-8" />
                  <p className="display-lg mt-2 leading-none!">{r.figure}</p>
                  <p className="text-lg leading-snug">{r.text}</p>
                  <h3 className="mt-auto pt-3 text-xl font-extrabold">
                    <Link href={r.href} className="inline-flex items-center gap-2 no-underline after:absolute after:inset-0 after:rounded-[1.5rem]">
                      {r.name} <ArrowRight aria-hidden className="size-5" />
                    </Link>
                  </h3>
                </Slab>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="context" title="Before you quote a number">
        <Caveat title="propensity is not uplift">
          A high Target A score means a household is likely to buy private label in that category — often because it already does. It does not mean the coupon caused the purchase.
        </Caveat>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Caveat level="note" title="source data">
            Target A uses a US grocer&apos;s data with relative day numbers and US dollars. The pipeline transfers to Bazaro; the numbers do not.
          </Caveat>
          <Caveat level="note" title="one campaign type dominates the test">
            {fmtPct(targetA.test_campaign_type_share.TypeA ?? null, 1)} of Target A test offers come from TypeA campaigns, so the test says little about other campaign types.
          </Caveat>
          <Caveat level="note" title="Target B is simulated">
            Membership, offers, signups and cancellations are generated. A model that recovers the generator&apos;s drivers says nothing about real customers.
          </Caveat>
        </div>
      </Section>
    </div>
  );
}
