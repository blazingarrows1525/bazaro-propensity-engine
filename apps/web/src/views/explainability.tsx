/**
 * The full "What drives a score" page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld
 * builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import Image from "next/image";
import { BarList } from "@/components/charts/bar-list";
import { ChartFrame } from "@/components/charts/chart-frame";
import { ContributionBars } from "@/components/charts/contribution-bars";
import { ValueTowers } from "@/components/charts/value-towers";
import { Finding, Fold } from "@/components/dashboard/finding";
import { PageHeader, Panel, Period, Section } from "@/components/dashboard/layout";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { HowTabs } from "@/components/shell/how-tabs";
import { DataTable } from "@/components/tables/data-table";
import { ScrollRegion } from "@/components/tables/scroll-region";
import { ArrowLink } from "@/components/ui/arrow-link";
import beeswarm from "@/data/generated/figures/shap_beeswarm_target_a.png";
import { explainability, targetA } from "@/lib/data";
import { FAMILY_NAMES, featureName } from "@/lib/feature-names";
import { fmtCount, fmtDecimal, fmtPct, fmtProbability } from "@/lib/format";

/** The five kinds of input among the strongest, by the first part of their code name. */
const KINDS = [
  { key: "cc", text: "this household's own history in the category of the offer" },
  { key: "comm", text: "how all households buy that category" },
  { key: "cust", text: "everything else this household buys" },
  { key: "camp", text: "what the campaign offers" },
  { key: "demo", text: "anonymised household groups" },
];

export default function ExplainabilityView() {
  const e = explainability;
  const ex = e.illustrative_example;
  const top = e.global_target_a.slice(0, 15);
  const kinds = KINDS.map((k) => {
    const mine = e.global_target_a.filter((g) => g.feature.split("_")[0] === k.key);
    return { ...k, name: FAMILY_NAMES[k.key]!, share: mine.reduce((s, g) => s + g.share, 0), n: mine.length };
  });
  const rest = 1 - kinds.reduce((s, k) => s + k.share, 0);
  const all = [...kinds, { key: "rest", name: "All the others", text: "the inputs outside the strongest", share: rest, n: targetA.shap_top.length ? 62 - e.global_target_a.length : 0 }];
  return (
    <div className="space-y-14">
      <HowTabs here="/app/explainability" />
      <PageHeader
        tone="a"
        eyebrow="How it works"
        title="What drives a score"
        ground="lilac"
        cast={["cream", "ice-cream", "peas"]}
        badges={<ProvenanceBadge kind="real" detail="Target A" />}
        description="Every score is a sum of pushes up and pushes down. Here is one taken apart, and then all of them together."
        meta={<Period>{e.meta.evaluation_period}</Period>}
      />

      <Section id="example" title="One score, taken apart">
        {ex.available ? (
          <Panel className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
              <p className="max-w-2xl text-pretty text-lg">
                {ex.input}. It scores <strong>{fmtProbability(ex.probability)}</strong>. Bars to the right push the score up, bars to the left push it down.
              </p>
              <ProvenanceBadge kind="real" detail={ex.model_version ? `model v${ex.model_version}` : "model version not confirmed"} />
            </div>
            <ContributionBars
              caption="Largest contributions for the demo feature vector (raw log-odds)"
              tone="a"
              inputLabel="input (median)"
              rows={ex.reasons.map((r) => ({ feature: r.feature, value: r.input_value, contribution: r.contribution_log_odds, direction: r.direction }))}
            />
            <Fold label="The sum behind it" always>
              <p className="mt-3 max-w-3xl">
                Raw log-odds {fmtDecimal(ex.raw_log_odds, 3)} = base {fmtDecimal(ex.base_log_odds, 3)} + contributions. The probability is calibrated (isotonic) from that raw score, so the bars do not add up to percentage points of it.
                The same code as the scoring API scored a vector of per-feature medians. {ex.n_missing_features} features were unset (categorical) and scored as missing.
              </p>
            </Fold>
          </Panel>
        ) : (
          <Panel><p>{ex.reason}</p></Panel>
        )}
        <Caveat title="attribution, not causation">{e.semantics}</Caveat>
        <ArrowLink href="/app/scoring">Take your own score apart</ArrowLink>
      </Section>

      <Finding
        id="global"
        title={`${fmtPct(kinds[0]!.share, 0)} rests on this household's own history with the category`}
        text={<p>Which kinds of input move the score, on average over the test offers. &ldquo;Here&rdquo; is the category of the offer.</p>}
        why="the model mostly recognises habits. It says who tends to buy, not whom a coupon would convince."
        badge={<ProvenanceBadge kind="real" />}
        table={
          <DataTable caption="All exported SHAP shares" captionHidden dense rows={e.global_target_a} rowKey={(s) => s.feature}
            columns={[
              { key: "n", header: "Input", cell: (s) => featureName(s.feature) },
              { key: "f", header: "Name in the code", cell: (s) => <code>{s.feature}</code> },
              { key: "s", header: "Share of mean |SHAP|", align: "right", cell: (s) => fmtPct(s.share) },
            ]} />
        }
        moreLabel="The strongest inputs one by one, and which way they push"
        more={
          <>
            <ChartFrame
              title="Share of mean |SHAP|, top 15 features"
              description="TreeSHAP on the uncalibrated booster; share of the average absolute contribution."
              provenance="real"
              source="reports/evaluation/model_evaluation.json"
              summary={`The four largest shares are ${top.slice(0, 4).map((s) => `${featureName(s.feature)} ${fmtPct(s.share)}`).join(", ")}.`}
              table={
                <DataTable caption="Top 15 SHAP shares" captionHidden dense rows={top} rowKey={(s) => s.feature}
                  columns={[{ key: "f", header: "Feature", cell: (s) => <code>{s.feature}</code> }, { key: "s", header: "Share", align: "right", cell: (s) => fmtPct(s.share) }]} />
              }
            >
              <BarList data={top.map((s) => ({ label: featureName(s.feature), value: s.share }))} valueFormat="pct" tone="a" code={false} />
            </ChartFrame>
            <figure className="panel min-w-0 space-y-3 p-4 sm:p-7">
              <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                {/* the ChartFrame header pattern: the badge sits beside the title until both cannot fit */}
                <h3 className="min-w-0 grow basis-40 text-xl font-extrabold">Direction of effect (beeswarm)</h3>
                <ProvenanceBadge kind="real" className="ml-auto shrink-0" />
              </div>
              <p className="text-muted-foreground">
                Each dot is one sampled test offer; darker blue is a higher value, further right pushes the score up. No identifiers are shown.
                <span className="sm:hidden"> Scroll the figure sideways to see the dots.</span>
              </p>
              {/* on a phone the figure keeps a readable size and scrolls sideways (V-12) */}
              <ScrollRegion label="SHAP beeswarm figure" className="border-0">
                <Image
                  src={beeswarm}
                  alt="SHAP beeswarm for the top 20 Target A features. More, and more recent, private-label history in the category pushes scores up; categories with little private-label share push them down. Demographic features sit near zero."
                  sizes="(min-width: 1280px) 520px, 640px"
                  className="h-auto w-full min-w-[640px] rounded-control border border-border-subtle bg-white sm:min-w-0"
                />
              </ScrollRegion>
              <figcaption className="text-sm text-muted-foreground">Source: reports/figures/model/04_shap_beeswarm.png ({e.meta.evaluation_period})</figcaption>
            </figure>
          </>
        }
      >
        <ValueTowers
          low
          ground="lilac"
          label={`Share of the model's output by kind of input: ${all.map((k) => `${k.name} ${fmtPct(k.share, 0)}`).join(", ")}.`}
          rows={[""]}
          cols={all.map((k) => k.name)}
          values={[all.map((k) => k.share)]}
          unit="pct0"
          notes={[all.map((k) => `of the score comes from ${k.text}`)]}
          more={[all.map((k) => (k.key === "rest" ? null : `${fmtCount(k.n)} of the ${e.global_target_a.length} strongest inputs`))]}
        />
      </Finding>

      <Section id="target-b" title="And the membership model (SYNTHETIC)">
        <SyntheticBanner compact>Gain shares of a model trained on simulated labels; they show what the model learned from the generator, not drivers of real membership.</SyntheticBanner>
        <Fold label="See what it listens to" big>
          <div className="mt-4 space-y-4">
            <ChartFrame
              title="LightGBM gain share (Target B, SYNTHETIC)"
              description="Share of total split gain, top 15 features."
              provenance="synthetic"
              source="reports/evaluation/target_b_report.json"
              summary={`Largest gain shares: ${e.target_b_gain_share.rows.slice(0, 3).map((r) => `${featureName(r.feature)} ${fmtPct(r.share)}`).join(", ")}.`}
              table={
                <DataTable caption="Target B gain shares (SYNTHETIC)" captionHidden dense rows={e.target_b_gain_share.rows} rowKey={(r) => r.feature}
                  columns={[{ key: "f", header: "Feature", cell: (r) => <code>{r.feature}</code> }, { key: "s", header: "Gain share", align: "right", cell: (r) => fmtPct(r.share) }]} />
              }
            >
              <BarList data={e.target_b_gain_share.rows.map((r) => ({ label: featureName(r.feature), value: r.share }))} valueFormat="pct" tone="b" code={false} />
            </ChartFrame>
            <p className="max-w-3xl">
              Gain share and SHAP share are different measures, and the two targets have different labels, so these bars are not comparable with the Target A chart above.
            </p>
          </div>
        </Fold>
      </Section>
    </div>
  );
}
