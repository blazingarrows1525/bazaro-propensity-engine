import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { ChartFrame } from "@/components/charts/chart-frame";
import { BarListChart } from "@/components/charts/charts";
import { PageHeader, Panel, Period, Prose, Section } from "@/components/dashboard/layout";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { DataTable } from "@/components/tables/data-table";
import { ScrollRegion } from "@/components/tables/scroll-region";
import beeswarm from "@/data/generated/figures/shap_beeswarm_target_a.png";
import { explainability, WITHHELD } from "@/lib/data";
import { fmtDecimal, fmtPct, fmtProbability, fmtSigned } from "@/lib/format";

export const metadata: Metadata = { title: "Explainability" };

export default function ExplainabilityPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Model intelligence"
        title="Explainability"
        badges={<ProvenanceBadge kind="real" detail="Target A" />}
        description="Per-score reasons are TreeSHAP contributions in the raw model's log-odds: a positive value raises the raw score, a negative one lowers it. They are not percentage points of the calibrated probability, and they explain the model, not customer behaviour."
        contents={[
          "Global importance (share of mean |SHAP|) and a beeswarm of direction of effect.",
          "An illustrative explanation of a demo feature vector built from aggregate medians — never a real household.",
          "Target B feature importance, labelled SYNTHETIC.",
        ]}
      />
    );
  }
  const e = explainability;
  const ex = e.illustrative_example;
  const top = e.global_target_a.slice(0, 15);
  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Model intelligence"
        title="Explainability"
        badges={<ProvenanceBadge kind="real" detail="Target A" />}
        description="What the Target A model relies on, and how to read a per-score explanation. Contributions explain the model's output; they are not causes of customer behaviour."
        meta={<Period>{e.meta.evaluation_period}</Period>}
      />

      <Section id="semantics" title="How to read a contribution">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel className="space-y-2 text-sm">
            <p className="flex items-center gap-2 font-semibold"><ArrowUpRight aria-hidden className="size-4 text-target-a" /> Positive contribution</p>
            <p className="text-muted-foreground">Raises the raw (uncalibrated) model score, in log-odds, relative to the model&apos;s average.</p>
          </Panel>
          <Panel className="space-y-2 text-sm">
            <p className="flex items-center gap-2 font-semibold"><ArrowDownRight aria-hidden className="size-4 text-warning" /> Negative contribution</p>
            <p className="text-muted-foreground">Lowers the raw model score. Base value plus all contributions equals the raw log-odds.</p>
          </Panel>
          <Panel className="space-y-2 text-sm">
            <p className="font-semibold">Not probability points</p>
            <p className="text-muted-foreground">The API&apos;s probability is calibrated (isotonic) from the raw score, so contributions do not add up to percentage points of it.</p>
          </Panel>
        </div>
        <Caveat title="attribution, not causation">{e.semantics}</Caveat>
      </Section>

      <Section id="global" title="Global importance (Target A)">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <ChartFrame
            title="Share of mean |SHAP|, top 15 features"
            description="TreeSHAP on the uncalibrated booster; share of the average absolute contribution."
            provenance="real"
            source="reports/evaluation/model_evaluation.json"
            summary={`The four largest shares are ${top.slice(0, 4).map((s) => `${s.feature} ${fmtPct(s.share)}`).join(", ")}.`}
            table={
              <DataTable caption="All exported SHAP shares" captionHidden dense rows={e.global_target_a} rowKey={(s) => s.feature}
                columns={[{ key: "f", header: "Feature", cell: (s) => <code>{s.feature}</code> }, { key: "s", header: "Share", align: "right", cell: (s) => fmtPct(s.share) }]} />
            }
          >
            <BarListChart data={top.map((s) => ({ label: s.feature, value: s.share }))} valueFormat="pct" tone="a" valueLabel="Share of mean |SHAP|" />
          </ChartFrame>
          <figure className="min-w-0 space-y-3 rounded-card border border-border-subtle bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
              {/* the ChartFrame header pattern: the badge sits beside the title until both cannot fit */}
              <h3 className="min-w-0 grow basis-40 text-base font-semibold">Direction of effect (beeswarm)</h3>
              <ProvenanceBadge kind="real" className="ml-auto shrink-0" />
            </div>
            <p className="text-sm text-muted-foreground">
              Each dot is one sampled test offer; colour is the feature value (darker blue is higher), position is its contribution.
              An aggregate plot: no identifiers are shown.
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
            <figcaption className="text-xs text-muted-foreground">Source: reports/figures/model/04_shap_beeswarm.png ({e.meta.evaluation_period})</figcaption>
          </figure>
        </div>
      </Section>

      <Section id="example" title="Illustrative explanation">
        {ex.available ? (
          <Panel className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{ex.input}</p>
              <ProvenanceBadge kind="real" detail={ex.model_version ? `model v${ex.model_version}` : "model version not confirmed"} />
            </div>
            <p className="text-sm text-muted-foreground">
              The same code as the scoring API scored a vector of per-feature medians, so no real household is shown.
              Calibrated probability <strong className="text-foreground">{fmtProbability(ex.probability)}</strong>; raw log-odds{" "}
              {fmtDecimal(ex.raw_log_odds, 3)} = base {fmtDecimal(ex.base_log_odds, 3)} + contributions. {ex.n_missing_features} features
              were unset (categorical) and scored as missing.
            </p>
            <DataTable
              caption="Largest contributions for the demo feature vector (raw log-odds)"
              rows={ex.reasons}
              rowKey={(r) => r.feature}
              columns={[
                { key: "f", header: "Feature", cell: (r) => <code>{r.feature}</code> },
                { key: "v", header: "Input (median)", align: "right", cell: (r) => (r.input_value === null ? "missing" : String(r.input_value)) },
                { key: "c", header: "Contribution", align: "right", cell: (r) => fmtSigned(r.contribution_log_odds) },
                { key: "d", header: "Direction", cell: (r) => (r.direction === "raises" ? "raises the score" : "lowers the score") },
              ]}
            />
          </Panel>
        ) : (
          <Caveat title="not available in this export">{ex.reason}</Caveat>
        )}
        <p className="text-sm">
          Live explanations for any feature vector are in the{" "}
          <Link href="/app/scoring" className="font-medium text-target-a underline">scoring playground</Link> (local Docker build).
        </p>
      </Section>

      <Section id="target-b" title="Target B feature importance (SYNTHETIC)">
        <SyntheticBanner compact>Gain shares of a model trained on simulated labels; they show what the model learned from the generator, not drivers of real membership.</SyntheticBanner>
        <ChartFrame
          title="LightGBM gain share (Target B, SYNTHETIC)"
          description="Share of total split gain, top 15 features."
          provenance="synthetic"
          source="reports/evaluation/target_b_report.json"
          summary={`Largest gain shares: ${e.target_b_gain_share.rows.slice(0, 3).map((r) => `${r.feature} ${fmtPct(r.share)}`).join(", ")}.`}
          table={
            <DataTable caption="Target B gain shares (SYNTHETIC)" captionHidden dense rows={e.target_b_gain_share.rows} rowKey={(r) => r.feature}
              columns={[{ key: "f", header: "Feature", cell: (r) => <code>{r.feature}</code> }, { key: "s", header: "Gain share", align: "right", cell: (r) => fmtPct(r.share) }]} />
          }
        >
          <BarListChart data={e.target_b_gain_share.rows.map((r) => ({ label: r.feature, value: r.share }))} valueFormat="pct" tone="b" valueLabel="Gain share" />
        </ChartFrame>
        <Prose>
          <p className="text-sm text-muted-foreground">
            Gain share and SHAP share are different measures, and the two targets have different labels, so these bars are not
            comparable with the Target A chart above.
          </p>
        </Prose>
      </Section>
    </div>
  );
}
