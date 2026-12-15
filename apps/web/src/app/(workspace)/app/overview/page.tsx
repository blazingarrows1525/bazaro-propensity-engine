import type { Metadata } from "next";
import { WithheldPage } from "@/components/provenance/withheld";
import { ArrowLink } from "@/components/ui/arrow-link";
import { Metric, MetricGrid, PageHeader, Panel, Period, Section } from "@/components/dashboard/layout";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { ModelStatusPanel } from "@/components/system/model-status";
import { LIVE_DEPLOYMENT } from "@/lib/deployment";
import { exportIndex, headlineA, headlineB, targetA, targetB, WITHHELD } from "@/lib/data";
import { fmtCount, fmtDecimal, fmtPct, fmtRatio, fmtTimestamp } from "@/lib/format";
import { DEFS } from "@/lib/definitions";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace"
        title="Overview"
        description="Two separate prediction objectives: Target A is learned from real retail data (REAL); Target B is learned from a simulated membership programme (SYNTHETIC). Their results are never combined."
        badges={<><ProvenanceBadge kind="real" detail="Target A" /><ProvenanceBadge kind="synthetic" detail="Target B" /></>}
        contents={[
          "Target A (REAL, dunnhumby): out-of-time test metrics — PR-AUC over the base rate, top-decile lift, calibration error, base rate.",
          "Target B (SYNTHETIC): the same metrics on simulated membership labels, in a separate, labelled panel.",
          "Live API and model status (local Docker build only).",
          "Caveats: propensity is not uplift; US grocery data with relative days; one campaign type dominates the test; Target B is simulated.",
        ]}
      />
    );
  }
  const a = headlineA();
  const b = headlineB();
  const typeA = targetA.test_campaign_type_share.TypeA;
  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="Workspace"
        title="Overview"
        description="Two separate prediction objectives. Target A is learned from real retail data; Target B is learned from a simulated membership programme. Their numbers are never combined or ranked against each other."
        meta={
          <>
            <Period>Export generated {fmtTimestamp(exportIndex.meta.generated_at)}</Period>
            <span>
              Models: Target A v{exportIndex.models.target_a?.version ?? "—"}, Target B v{exportIndex.models.target_b?.version ?? "—"} (artifact manifest)
            </span>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel tone="a" className="flex flex-col gap-5 transition-shadow duration-[var(--motion-fast)] hover:shadow-[var(--elevation-2)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Target A — premium trade-up</h2>
            <ProvenanceBadge kind="real" detail="dunnhumby" />
          </div>
          <p className="text-sm text-muted-foreground">{targetA.definition.question}</p>
          <MetricGrid cols={2}>
            <Metric size="lg" tone="a" label="PR-AUC ÷ base rate" value={fmtRatio(a.pr_auc_over_base_rate)} note={`target ≥ ${targetA.brief_targets.pr_auc_over_base_rate}×`} definition={DEFS.prAucRatio} />
            <Metric size="lg" tone="a" label="Top-decile lift" value={fmtRatio(a.top_decile_lift)} note={`target ≥ ${targetA.brief_targets.top_decile_lift}×`} definition={DEFS.lift} />
            <Metric tone="a" label="ECE" value={fmtDecimal(a.ece)} note={`target ≤ ${targetA.brief_targets.ece}`} definition={DEFS.ece} />
            <Metric tone="a" label="Base rate" value={fmtPct(a.base_rate)} note={`${fmtCount(a.n)} test offers`} definition={DEFS.baseRate} />
          </MetricGrid>
          <p className="text-xs text-muted-foreground">
            Calibrated LightGBM, out-of-time {targetA.meta.evaluation_period}. Outcome: {targetA.definition.outcome_proxy}.
          </p>
          <ArrowLink href="/app/target-a" tone="a" className="mt-auto self-start text-sm">
            Target A model evidence
          </ArrowLink>
        </Panel>

        <Panel tone="b" className="flex flex-col gap-5 transition-shadow duration-[var(--motion-fast)] hover:shadow-[var(--elevation-2)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Target B — Bazaro Plus membership</h2>
            <ProvenanceBadge kind="synthetic" />
          </div>
          <SyntheticBanner compact>
            Simulated membership events on real households. These metrics show the pipeline learns the simulation, not real signup behaviour.
          </SyntheticBanner>
          <MetricGrid cols={2}>
            <Metric size="lg" tone="b" label="PR-AUC ÷ base rate" value={fmtRatio(b.test.pr_auc_over_base_rate)} note="SYNTHETIC labels" definition={DEFS.prAucRatio} />
            <Metric size="lg" tone="b" label="Top-decile lift" value={fmtRatio(b.test.top_decile_lift)} note="SYNTHETIC labels" definition={DEFS.lift} />
            <Metric tone="b" label="ECE" value={fmtDecimal(b.test.ece)} note="SYNTHETIC labels" definition={DEFS.ece} />
            <Metric tone="b" label="Base rate" value={fmtPct(b.test.base_rate)} note={`${fmtCount(b.test.n)} test rows`} definition={DEFS.baseRate} />
          </MetricGrid>
          <p className="text-xs text-muted-foreground">
            Calibrated LightGBM, {targetB.meta.evaluation_period}; generator v{targetB.generator.version}, seed {targetB.generator.seed}.
          </p>
          <ArrowLink href="/app/target-b" tone="b" className="mt-auto self-start text-sm">
            Target B synthetic evidence
          </ArrowLink>
        </Panel>
      </div>

      <Section id="api" title="Scoring API" description={`${LIVE_DEPLOYMENT ? "On this public site the scoring API is the web service itself, running a sealed copy of both models." : "Live state of the local FastAPI service."} Analytics on these pages come from the committed aggregate export and work without it.`}>
        <Panel>
          <ModelStatusPanel />
        </Panel>
      </Section>

      <Section id="context" title="Read these results in context">
        <Caveat title="propensity is not uplift">
          A high Target A score means a household is likely to buy private label in that category — often because it already does. It does not mean the coupon caused the purchase.
        </Caveat>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Caveat level="note" title="source data">
            Target A uses a US grocer&apos;s data with relative day numbers and US dollars. The pipeline transfers to Bazaro; the numbers do not.
          </Caveat>
          <Caveat level="note" title="one campaign type dominates the test">
            {fmtPct(typeA ?? null, 1)} of Target A test offers come from TypeA campaigns, so the test says little about other campaign types.
          </Caveat>
          <Caveat level="note" title="Target B is simulated">
            Membership, offers, signups and cancellations are generated. A model that recovers the generator&apos;s drivers says nothing about real customers.
          </Caveat>
        </div>
      </Section>
    </div>
  );
}
