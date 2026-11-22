import type { Metadata } from "next";
import { CheckCircle2, CircleX } from "lucide-react";
import { ChartFrame } from "@/components/charts/chart-frame";
import { BarListChart, LineChart } from "@/components/charts/charts";
import { Metric, MetricGrid, PageHeader, Panel, Period, Prose, Section } from "@/components/dashboard/layout";
import { ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { DataTable } from "@/components/tables/data-table";
import { headlineB, targetB, WITHHELD } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtDecimal, fmtPct, fmtRatio, humanise } from "@/lib/format";

export const metadata: Metadata = { title: "Target B — membership (SYNTHETIC)" };

const SRC = "reports/evaluation/target_b_report.json (SYNTHETIC test fold)";
const SRC_BUILD = "reports/synthetic/target_b_build_report.json (SYNTHETIC)";

const ci = (v: [number, number] | null | undefined, f: (x: number) => string) => (v ? `${f(v[0])} – ${f(v[1])}` : "—");

export default function TargetBPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace · Target B · SYNTHETIC"
        title="Target B — membership (SYNTHETIC)"
        badges={<ProvenanceBadge kind="synthetic" />}
        description="Will an eligible non-member join Bazaro Plus within 90 days of a scoring day — in a simulated membership programme built on real dunnhumby households? Membership events and labels are SYNTHETIC; they are not evidence about real signups."
        extra={<SyntheticBanner />}
        contents={[
          "Why the labels are synthetic, and the provenance of each layer.",
          "The simulation design: eligibility, scoring every 28 days, 90-day horizon, synthetic offers, hidden household taste, fixed seed.",
          "Simulated membership status, signup rates by scoring day and models on the SYNTHETIC test fold with bootstrap intervals.",
          "Whether the model recovers the generator's drivers, 20 integrity checks and the limitations.",
        ]}
      />
    );
  }
  const b = targetB;
  const head = headlineB();
  const g = b.generator;
  const status = Object.entries(b.membership.status_at_end).map(([k, v]) => ({ label: humanise(k), value: v }));
  const checksPassed = b.integrity_checks.filter((c) => c.passed).length;

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Workspace · Target B · SYNTHETIC"
        title="Target B — membership (SYNTHETIC)"
        badges={<ProvenanceBadge kind="synthetic" />}
        description="Will an eligible non-member join Bazaro Plus within 90 days of a scoring day — in a simulated membership programme built on real dunnhumby households?"
        meta={
          <>
            <Period>{b.meta.evaluation_period}</Period>
            <span>Generator v{g.version}, seed {g.seed} · model v{b.meta.model_version ?? "—"}</span>
          </>
        }
      />

      <SyntheticBanner>{b.banner.replace(/^SYNTHETIC\.\s*/, "")}</SyntheticBanner>

      <Section id="kpis" title="SYNTHETIC test-fold performance" description="Calibrated LightGBM on the SYNTHETIC test fold. It measures how well the pipeline recovers the simulated process.">
        <MetricGrid>
          <Metric size="lg" tone="b" label="PR-AUC ÷ base rate" value={fmtRatio(head.test.pr_auc_over_base_rate)} note={`SYNTHETIC · 95% CI of PR-AUC ${ci(head.pr_auc_95ci, (x) => fmtDecimal(x))}`} definition={DEFS.prAucRatio} />
          <Metric size="lg" tone="b" label="Top-decile lift" value={fmtRatio(head.test.top_decile_lift)} note={`SYNTHETIC · 95% CI ${ci(head.top_decile_lift_95ci, (x) => fmtRatio(x))}`} definition={DEFS.lift} />
          <Metric size="lg" tone="b" label="ECE" value={fmtDecimal(head.test.ece)} note="SYNTHETIC" definition={DEFS.ece} />
          <Metric size="lg" tone="b" label="Base rate" value={fmtPct(head.test.base_rate)} note={`SYNTHETIC · ${fmtCount(head.test.positives)} of ${fmtCount(head.test.n)} rows`} definition={DEFS.baseRate} />
        </MetricGrid>
        <p className="text-sm text-muted-foreground">
          These numbers are not comparable with Target A: different label, population and base rate, and the label is simulated.
        </p>
      </Section>

      <Section id="why" title="Why the labels are synthetic">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Prose>
            <p>
              No public retail dataset records a membership programme, and the mentor confirmed that real Bazaro membership data
              will not be provided. The project therefore simulates a programme on the same 2,500 real dunnhumby households, so
              the features are real behaviour while the outcome is generated.
            </p>
            <p>
              A weekly join chance depends on each household&apos;s real recent spend, visits, coupon use and private-label share,
              plus synthetic membership offers, a launch boost, a sign-up drive, a hidden household taste that no feature can see,
              and chance. Members never re-join, and every label has its full 90-day window.
            </p>
          </Prose>
          <DataTable
            caption="Provenance of each layer"
            rows={Object.entries(b.provenance)}
            rowKey={([k]) => k}
            columns={[
              { key: "l", header: "Layer", cell: ([k]) => humanise(k) },
              { key: "p", header: "Provenance", cell: ([, v]) => (v.startsWith("SYNTHETIC") ? <strong className="text-target-b-deep">{v}</strong> : v) },
            ]}
          />
        </div>
      </Section>

      <Section id="generator" title="Simulation design (SYNTHETIC)">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel tone="b" className="text-sm">
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[11rem_1fr]">
              <dt className="font-medium">Programme</dt>
              <dd>{g.program.name}: launches on day {g.program.launch_day}; weekly join checks to day {g.program.data_end_day}</dd>
              <dt className="font-medium">Eligibility</dt>
              <dd>at least {g.eligibility.min_baskets} baskets in the last {g.eligibility.window_days} days, not currently a member</dd>
              <dt className="font-medium">Scoring days</dt>
              <dd>every {g.program.scoring_step_days} days; the label is a signup in [s, s + {b.labels.horizon_days})</dd>
              <dt className="font-medium">Offers</dt>
              <dd>
                from day {g.offers.first_day}, every {g.offers.cadence_days} days, to a random {fmtPct(g.offers.share, 0)} of eligible
                non-members ({fmtCount(b.offers.offers_sent)} offers to {fmtCount(b.offers.households_offered)} households); each raises
                the join log-odds for {g.offer_window_days} days
              </dd>
              <dt className="font-medium">Hidden taste</dt>
              <dd>household random effect, standard deviation {g.hidden_taste_sd} (invisible to every feature)</dd>
              <dt className="font-medium">Timing</dt>
              <dd>launch boost {g.launch_boost}; sign-up drive on days {g.drive_window_days[0]}–{g.drive_window_days[1]} (+{g.drive_boost})</dd>
            </dl>
          </Panel>
          <DataTable
            caption="Generator drivers (log-odds coefficients, SYNTHETIC)"
            rows={g.drivers}
            rowKey={(d) => d.driver}
            columns={[
              { key: "d", header: "Driver", cell: (d) => <code>{d.driver}</code> },
              { key: "c", header: "Coefficient", align: "right", cell: (d) => fmtDecimal(d.coefficient, 2) },
            ]}
          />
        </div>
      </Section>

      <Section id="data" title="Simulated membership (SYNTHETIC)">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ChartFrame
            title="Membership status at day 711"
            description={`${fmtCount(b.membership.households)} real households; ${fmtPct(b.membership.joined_share)} joined at some point (SYNTHETIC).`}
            provenance="synthetic"
            source={SRC_BUILD}
            summary={status.map((s) => `${s.label}: ${fmtCount(s.value)}`).join(", ")}
            table={
              <DataTable caption="SYNTHETIC status counts" captionHidden dense rows={status} rowKey={(s) => s.label}
                columns={[{ key: "s", header: "Status", cell: (s) => s.label }, { key: "n", header: "Households", align: "right", cell: (s) => fmtCount(s.value) }]} />
            }
          >
            <BarListChart data={status} valueFormat="count" tone="b" valueLabel="Households" />
          </ChartFrame>
          <ChartFrame
            title="90-day signup rate by scoring day"
            description={`${fmtCount(b.labels.rows)} label rows, ${fmtCount(b.labels.positives)} positive (SYNTHETIC). The launch boost and sign-up drive are visible.`}
            provenance="synthetic"
            source={SRC_BUILD}
            summary={`The SYNTHETIC signup rate starts at ${fmtPct(b.labels.by_scoring_day[0]?.rate)} on day ${b.labels.by_scoring_day[0]?.scoring_day} and is ${fmtPct(b.labels.by_scoring_day.at(-1)?.rate)} by day ${b.labels.by_scoring_day.at(-1)?.scoring_day}.`}
            table={
              <DataTable caption="SYNTHETIC labels by scoring day" captionHidden dense rows={b.labels.by_scoring_day} rowKey={(d) => String(d.scoring_day)}
                columns={[
                  { key: "d", header: "Scoring day", cell: (d) => d.scoring_day },
                  { key: "e", header: "Eligible non-members", align: "right", cell: (d) => fmtCount(d.eligible_non_members) },
                  { key: "p", header: "Signups in 90 days", align: "right", cell: (d) => fmtCount(d.positives) },
                  { key: "r", header: "Rate", align: "right", cell: (d) => fmtPct(d.rate) },
                ]} />
            }
          >
            <LineChart
              series={[{ name: "90-day signup rate (SYNTHETIC)", tone: "b", points: b.labels.by_scoring_day.map((d) => ({ x: d.scoring_day, y: d.rate })) }]}
              xLabel="Scoring day (relative)"
              yLabel="Signup rate"
              xFormat="count"
              yFormat="pct0"
              yDomain={[0, 0.2]}
            />
          </ChartFrame>
        </div>
        <DataTable
          caption="Join rate by real programme-period spend and basket quartile (SYNTHETIC outcome): behaviour drives signup but does not determine it"
          rows={Object.keys(b.behaviour_check.join_rate_by_programme_spend_quartile ?? {})}
          rowKey={(q) => q}
          columns={[
            { key: "q", header: "Quartile", cell: (q) => q },
            { key: "s", header: "By spend", align: "right", cell: (q) => fmtPct(b.behaviour_check.join_rate_by_programme_spend_quartile?.[q]) },
            { key: "b", header: "By baskets", align: "right", cell: (q) => fmtPct(b.behaviour_check.join_rate_by_programme_basket_quartile?.[q]) },
          ]}
        />
      </Section>

      <Section id="models" title="Models on the SYNTHETIC test fold" description={`Household-cluster bootstrap with ${head.bootstrap_replicates ?? "—"} replicates. Intervals overlap: on ${fmtCount(b.folds.test?.unique_positive_households)} positive households no learner is clearly best.`}>
        <DataTable
          caption="SYNTHETIC test fold: baseline, rule, logistic regression and LightGBM"
          rows={b.results}
          rowKey={(r) => r.display}
          columns={[
            { key: "m", header: "Model", cell: (r) => r.display },
            { key: "pr", header: "PR-AUC (95% CI)", align: "right", cell: (r) => `${fmtDecimal(r.test.pr_auc)} (${ci(r.pr_auc_95ci, (x) => fmtDecimal(x))})` },
            { key: "ratio", header: "÷ base", align: "right", cell: (r) => fmtRatio(r.test.pr_auc_over_base_rate) },
            { key: "lift", header: "Lift (95% CI)", align: "right", cell: (r) => `${fmtRatio(r.test.top_decile_lift)} (${ci(r.top_decile_lift_95ci, (x) => fmtRatio(x))})` },
            { key: "h", header: "Lift, one row per household", align: "right", cell: (r) => fmtRatio(r.one_row_per_household_lift) },
            { key: "ece", header: "ECE", align: "right", cell: (r) => fmtDecimal(r.test.ece) },
          ]}
        />
        <p className="text-sm text-muted-foreground">
          Fold sizes (SYNTHETIC): train {fmtCount(b.folds.train?.rows)} rows · validation {fmtCount(b.folds.valid?.rows)} · test {fmtCount(b.folds.test?.rows)},
          with 90-day embargo gaps between folds.
        </p>
      </Section>

      <Section id="drivers" title="Does the model find what the generator planted?">
        <ChartFrame
          title="LightGBM gain share, top 10 features"
          description="Share of total split gain. Basket frequency and coupon share correspond to the generator's own drivers (SYNTHETIC)."
          provenance="synthetic"
          source={SRC}
          summary={`The top features are ${b.gain_share_top10.slice(0, 3).map((x) => `${x.feature} (${fmtPct(x.share)})`).join(", ")}.`}
          table={
            <DataTable caption="Gain shares" captionHidden dense rows={b.gain_share_top10} rowKey={(x) => x.feature}
              columns={[{ key: "f", header: "Feature", cell: (x) => <code>{x.feature}</code> }, { key: "s", header: "Gain share", align: "right", cell: (x) => fmtPct(x.share) }]} />
          }
        >
          <BarListChart data={b.gain_share_top10.map((x) => ({ label: x.feature, value: x.share }))} valueFormat="pct" tone="b" valueLabel="Gain share" />
        </ChartFrame>
      </Section>

      <Section id="checks" title={`Integrity checks: ${checksPassed} of ${b.integrity_checks.length} passed`} description="Run on every build; any violation stops the build. Each has a unit test that breaks the data on purpose.">
        <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {b.integrity_checks.map((c) => (
            <li key={c.check} className="flex gap-2">
              {c.passed ? (
                <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
              )}
              <span>
                <span className="sr-only">{c.passed ? "Passed: " : "Failed: "}</span>
                <code>{c.check}</code>
                {c.detail ? <span className="text-muted-foreground"> — {c.detail}</span> : null}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Leakage audit: features were unchanged when every row on or after the cutoff was altered, at cutoffs{" "}
          {b.leakage_audit.map((l) => `${l.cutoff} (${l.invariant ? "invariant" : "CHANGED"})`).join(", ")}.
        </p>
      </Section>

      <Section id="limits" title="Limitations">
        <Prose>
          <ul className="list-disc space-y-2 pl-5">
            <li>The process is invented. The coefficients are plausible choices, not estimates from a real programme.</li>
            <li>The features overlap with the generator&apos;s inputs by design, so a good score shows the pipeline works, not that real signups are predictable.</li>
            <li>Joining does not change a household&apos;s later shopping, because the transactions are fixed and real.</li>
            <li>One seed ({g.seed}); other seeds give the same process with different households joining.</li>
            <li>The eligibility rule is a simulation choice, not a Bazaro business rule.</li>
          </ul>
        </Prose>
      </Section>
    </div>
  );
}
