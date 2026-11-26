import type { Metadata } from "next";
import Link from "next/link";
import { ChartFrame } from "@/components/charts/chart-frame";
import { BarListChart, ColumnChart, LineChart } from "@/components/charts/charts";
import { Metric, MetricGrid, PageHeader, Panel, Period, Prose, Section } from "@/components/dashboard/layout";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { DataTable } from "@/components/tables/data-table";
import { targetA, WITHHELD } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtDayRange, fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";

export const metadata: Metadata = { title: "Target A — premium trade-up" };

const SRC_EVAL = "reports/evaluation/model_evaluation.json (test fold)";

export default function TargetAPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace · Target A"
        title="Target A — premium trade-up"
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description="Will a household buy a private-label product in the promoted category in the 30 days [C, C+30) after coupon exposure? Private label is a proxy for premium; the official premium definition is still an open decision (D-23)."
        contents={[
          "Definition, observation counts, censoring and the purged chronological split.",
          "Dummy, logistic regression and LightGBM compared on the out-of-time test fold.",
          "Lift by decile, cumulative capture, precision–recall curve and calibration, each with a data table.",
          "Habitual versus new private-label buyers, campaign waves and a rolling-origin check over three origins.",
          "Premium-definition sensitivity (validation fold only) and the TypeA campaign-concentration caveat.",
        ]}
      />
    );
  }
  const a = targetA;
  const head = a.models_test.find((m) => m.key === "lightgbm_calibrated")!;
  const test = a.split.test;
  const typeA = a.test_campaign_type_share.TypeA ?? null;
  const lgbmRolling = a.rolling.filter((r) => r.model === "LightGBM");
  const lrRolling = a.rolling.filter((r) => r.model === "logistic");
  const waves = a.rolling_segments.filter((r) => r.model === "LightGBM" && r.segment.startsWith("wave day"));
  const capture = [{ x: 0, y: 0 }, ...a.deciles.map((d) => ({ x: d.decile * 10, y: d.cum_capture }))];
  const reliability = a.reliability.filter((r) => r.n > 0 && r.mean_predicted !== null && r.observed_rate !== null);

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Workspace · Target A"
        title="Target A — premium trade-up"
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description={a.definition.question}
        meta={
          <>
            <Period>Test fold: exposure {fmtDayRange(test.min_cutoff, test.max_cutoff)}, outcomes to day {test.outcome_days[1]}</Period>
            <span>Model v{a.meta.model_version ?? "—"} · calibrated LightGBM ({a.lightgbm_trees} trees)</span>
          </>
        }
      />

      <Section id="definition" title="What is predicted">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Panel className="space-y-3 text-sm">
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_1fr]">
              <dt className="font-medium">Outcome</dt>
              <dd>{a.definition.outcome_proxy}</dd>
              <dt className="font-medium">Outcome window</dt>
              <dd>
                <code>{a.definition.window}</code> — {a.definition.window_note}
              </dd>
              <dt className="font-medium">Grain</dt>
              <dd>{a.definition.grain}</dd>
              <dt className="font-medium">Observations</dt>
              <dd>
                {fmtCount(a.label_stats.observations)} offers, {fmtCount(a.label_stats.positives)} positive ({fmtPct(a.label_stats.base_rate)});{" "}
                {a.label_stats.unique_campaigns} campaigns, {a.label_stats.unique_commodities} categories
              </dd>
              <dt className="font-medium">Censoring</dt>
              <dd>
                {fmtCount(a.label_stats.censored_excluded)} offers excluded because their 30-day window runs past the last data day ({a.label_stats.max_day}).
              </dd>
            </dl>
          </Panel>
          <div className="space-y-3">
            <Caveat title="the premium definition is not decided">{a.definition.premium_status}</Caveat>
            <Caveat title="exposure">{a.definition.exposure_note}</Caveat>
          </div>
        </div>
      </Section>

      <Section id="kpis" title="Test-fold performance" description="Out-of-time test fold, calibrated LightGBM. Brief targets: PR-AUC at least 4× the base rate, top-decile lift at least 3×, ECE at most 0.02.">
        <MetricGrid>
          <Metric size="lg" tone="a" label="PR-AUC ÷ base rate" value={fmtRatio(head.pr_auc_over_base_rate)} note={`PR-AUC ${fmtDecimal(head.pr_auc)}; ceiling ${fmtRatio(1 / (head.base_rate ?? 1), 1)}`} definition={DEFS.prAucRatio} />
          <Metric size="lg" tone="a" label="Top-decile lift" value={fmtRatio(head.top_decile_lift)} note="target ≥ 3×" definition={DEFS.lift} />
          <Metric size="lg" tone="a" label="ECE" value={fmtDecimal(head.ece)} note="target ≤ 0.02" definition={DEFS.ece} />
          <Metric size="lg" tone="a" label="Base rate" value={fmtPct(head.base_rate)} note={`${fmtCount(head.positives)} of ${fmtCount(head.n)} offers`} definition={DEFS.baseRate} />
        </MetricGrid>
        <Caveat title={`${fmtPct(typeA, 1)} of the test fold is TypeA`}>
          The test fold is almost entirely one TypeA campaign wave. These metrics are strong evidence for TypeA campaigns and
          weak evidence for TypeB or TypeC campaigns. The rolling-origin check below adds two earlier waves.
        </Caveat>
      </Section>

      <Section id="models" title="Model comparison (test fold)" description="Same rows, same label. The dummy model predicts the training rate for everyone.">
        <DataTable
          caption="Target A models on the out-of-time test fold"
          rows={a.models_test}
          rowKey={(r) => r.key}
          columns={[
            { key: "m", header: "Model", cell: (r) => r.display },
            { key: "prauc", header: "PR-AUC", align: "right", cell: (r) => fmtDecimal(r.pr_auc) },
            { key: "ratio", header: "÷ base rate", align: "right", cell: (r) => fmtRatio(r.pr_auc_over_base_rate) },
            { key: "roc", header: "ROC-AUC", align: "right", cell: (r) => fmtDecimal(r.roc_auc) },
            { key: "lift", header: "Top-decile lift", align: "right", cell: (r) => fmtRatio(r.top_decile_lift) },
            { key: "ece", header: "ECE", align: "right", cell: (r) => fmtDecimal(r.ece) },
          ]}
        />
        <p className="text-sm text-muted-foreground">
          LightGBM ranks a little better than the calibrated logistic regression and is clearly better calibrated. Isotonic
          calibration and early stopping used the validation fold only.
        </p>
      </Section>

      <Section id="ranking" title="Ranking and calibration">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ChartFrame
            title="Lift by score decile"
            description="Positive rate in each tenth of the test offers, ranked by score, divided by the overall rate."
            provenance="real"
            source={SRC_EVAL}
            summary={`Lift falls from ${fmtRatio(a.deciles[0]?.lift)} in the top decile to ${fmtRatio(a.deciles[9]?.lift)} in the bottom decile.`}
            table={
              <DataTable
                caption="Lift and capture by decile"
                captionHidden
                dense
                rows={a.deciles}
                rowKey={(d) => String(d.decile)}
                columns={[
                  { key: "d", header: "Decile", cell: (d) => d.decile },
                  { key: "n", header: "Offers", align: "right", cell: (d) => fmtCount(d.n) },
                  { key: "p", header: "Purchases", align: "right", cell: (d) => fmtCount(d.positives) },
                  { key: "r", header: "Hit rate", align: "right", cell: (d) => fmtPct(d.positive_rate) },
                  { key: "l", header: "Lift", align: "right", cell: (d) => fmtRatio(d.lift) },
                  { key: "c", header: "Cumulative capture", align: "right", cell: (d) => fmtPct(d.cum_capture) },
                ]}
              />
            }
          >
            <ColumnChart
              data={a.deciles.map((d) => ({ x: String(d.decile), y: d.lift }))}
              xLabel="Score decile (1 = highest)"
              yLabel="Lift"
              yFormat="ratio"
              tone="a"
              reference={{ y: 1, label: "random = 1×" }}
            />
          </ChartFrame>

          <ChartFrame
            title="Cumulative capture"
            description="Share of all test purchases reached when targeting the top share of offers, against random targeting."
            provenance="real"
            source={SRC_EVAL}
            summary={`The top 10% of offers hold ${fmtPct(a.deciles[0]?.cum_capture)} of purchases and the top 30% hold ${fmtPct(a.deciles[2]?.cum_capture)}; random targeting reaches 10% and 30%.`}
            table={
              <DataTable
                caption="Cumulative capture by share targeted"
                captionHidden
                dense
                rows={capture.slice(1)}
                rowKey={(d) => String(d.x)}
                columns={[
                  { key: "x", header: "Top share targeted", cell: (d) => `${d.x}%` },
                  { key: "m", header: "Model capture", align: "right", cell: (d) => fmtPct(d.y) },
                  { key: "r", header: "Random capture", align: "right", cell: (d) => `${d.x}%` },
                ]}
              />
            }
          >
            <LineChart
              series={[
                { name: "Calibrated LightGBM", tone: "a", points: capture.map((p) => ({ x: p.x, y: p.y })) },
                { name: "Random targeting", tone: "baseline", dashed: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 100, y: 1 }] },
              ]}
              xLabel="Top share of offers targeted (%)"
              yLabel="Share of purchases"
              xFormat="count"
              yFormat="pct0"
              xDomain={[0, 100]}
              yDomain={[0, 1]}
              xTicks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
            />
          </ChartFrame>

          {a.pr_curve ? (
            <ChartFrame
              title="Precision–recall curve"
              description="Interpolated precision at each recall level; the dashed line is the base rate (a random ranking)."
              provenance="real"
              source={SRC_EVAL}
              summary={`Precision stays far above the ${fmtPct(head.base_rate)} base rate across most recall levels; PR-AUC is ${fmtDecimal(head.pr_auc)}.`}
              table={
                <DataTable
                  caption="Precision at selected recall levels"
                  captionHidden
                  dense
                  rows={a.pr_curve.points.filter((_, i) => i % 10 === 0)}
                  rowKey={(p) => String(p.recall)}
                  columns={[
                    { key: "r", header: "Recall", cell: (p) => fmtPct(p.recall, 0) },
                    { key: "p", header: "Precision (interpolated)", align: "right", cell: (p) => fmtPct(p.precision) },
                  ]}
                />
              }
            >
              <LineChart
                series={[{ name: "Calibrated LightGBM", tone: "a", marker: "none", points: a.pr_curve.points.map((p) => ({ x: p.recall, y: p.precision })) }]}
                xLabel="Recall"
                yLabel="Precision"
                xFormat="pct0"
                yFormat="pct0"
                xDomain={[0, 1]}
                yDomain={[0, 1]}
                xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
                referenceY={{ y: head.base_rate ?? 0, label: `base rate ${fmtPct(head.base_rate)}` }}
              />
            </ChartFrame>
          ) : null}

          <ChartFrame
            title="Reliability (calibration)"
            description="Mean predicted probability against the observed purchase rate in 10 equal-width bins; on the diagonal means well calibrated."
            provenance="real"
            source={SRC_EVAL}
            summary={`Observed rates track predicted probabilities in every populated bin; ECE is ${fmtDecimal(head.ece)}.`}
            table={
              <DataTable
                caption="Reliability bins"
                captionHidden
                dense
                rows={a.reliability}
                rowKey={(r) => String(r.bin)}
                columns={[
                  { key: "b", header: "Bin", cell: (r) => `${fmtDecimal(r.lo, 1)}–${fmtDecimal(r.hi, 1)}` },
                  { key: "n", header: "Offers", align: "right", cell: (r) => fmtCount(r.n) },
                  { key: "p", header: "Mean predicted", align: "right", cell: (r) => fmtPct(r.mean_predicted) },
                  { key: "o", header: "Observed rate", align: "right", cell: (r) => fmtPct(r.observed_rate) },
                ]}
              />
            }
          >
            <LineChart
              series={[
                { name: "Observed rate", tone: "a", marker: "square", points: reliability.map((r) => ({ x: r.mean_predicted!, y: r.observed_rate! })) },
                { name: "Perfect calibration", tone: "baseline", dashed: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
              ]}
              xLabel="Mean predicted probability"
              yLabel="Observed rate"
              xFormat="pct0"
              yFormat="pct0"
              xDomain={[0, 1]}
              yDomain={[0, 1]}
              xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            />
          </ChartFrame>
        </div>
      </Section>

      <Section id="segments" title="Habitual and new-to-private-label buyers" description="Most of the lift comes from households that already buy private label in the category. Test fold.">
        <DataTable
          caption="Target A test-fold segments: calibrated logistic regression against calibrated LightGBM"
          rows={a.segments}
          rowKey={(r) => r.key}
          columns={[
            { key: "s", header: "Segment", cell: (r) => r.display },
            { key: "n", header: "Offers", align: "right", cell: (r) => fmtCount(r.lightgbm?.n) },
            { key: "b", header: "Base rate", align: "right", cell: (r) => fmtPct(r.lightgbm?.base_rate) },
            { key: "lp", header: "PR-AUC (LR / LGBM)", align: "right", cell: (r) => `${fmtDecimal(r.logistic?.pr_auc)} / ${fmtDecimal(r.lightgbm?.pr_auc)}` },
            { key: "ll", header: "Lift (LR / LGBM)", align: "right", cell: (r) => `${fmtRatio(r.logistic?.top_decile_lift)} / ${fmtRatio(r.lightgbm?.top_decile_lift)}` },
            { key: "le", header: "ECE (LR / LGBM)", align: "right", cell: (r) => `${fmtDecimal(r.logistic?.ece)} / ${fmtDecimal(r.lightgbm?.ece)}` },
          ]}
        />
        <p className="text-sm text-muted-foreground">
          New-to-private-label households still rank above random, but on a base rate near 1% their PR-AUC is low. A score
          that finds habitual buyers is a propensity score, not evidence that a coupon changes behaviour.
        </p>
      </Section>

      <Section
        id="rolling"
        title="Rolling-origin check across campaign waves"
        description={`Retrained at three origins with fixed settings, each time only on offers whose outcome window ${a.rolling_protocol.outcome_window_days.split(" (")[0]} closed before the origin. Calibration: ${a.rolling_protocol.calibration}.`}
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ChartFrame
            title="Top-decile lift by origin"
            description="Each point evaluates the campaigns from that origin to the next."
            provenance="real"
            source="reports/evaluation/rolling_origin_target_a.json"
            summary={`LightGBM lift ranges from ${fmtRatio(Math.min(...lgbmRolling.map((r) => r.top_decile_lift ?? 99)))} to ${fmtRatio(Math.max(...lgbmRolling.map((r) => r.top_decile_lift ?? 0)))} and beats logistic regression at every origin.`}
            table={
              <DataTable
                caption="Rolling-origin results"
                captionHidden
                dense
                rows={a.rolling}
                rowKey={(r) => `${r.origin}-${r.model}`}
                columns={[
                  { key: "o", header: "Origin", cell: (r) => `day ${r.origin}` },
                  { key: "m", header: "Model", cell: (r) => r.model },
                  { key: "t", header: "Train rows", align: "right", cell: (r) => fmtCount(r.train_rows) },
                  { key: "e", header: "Eval rows", align: "right", cell: (r) => fmtCount(r.eval_rows) },
                  { key: "pr", header: "PR-AUC ÷ base", align: "right", cell: (r) => fmtRatio(r.pr_auc_over_base_rate) },
                  { key: "l", header: "Lift", align: "right", cell: (r) => fmtRatio(r.top_decile_lift) },
                  { key: "ece", header: "ECE", align: "right", cell: (r) => fmtDecimal(r.ece, 4) },
                ]}
              />
            }
          >
            <LineChart
              series={[
                { name: "LightGBM", tone: "a", points: lgbmRolling.map((r) => ({ x: r.origin, y: r.top_decile_lift })) },
                { name: "Logistic regression", tone: "baseline", dashed: true, marker: "square", points: lrRolling.map((r) => ({ x: r.origin, y: r.top_decile_lift })) },
              ]}
              xLabel="Origin (relative day)"
              yLabel="Top-decile lift"
              xFormat="count"
              yFormat="ratio"
              xTicks={a.rolling_protocol.origins}
              yDomain={[4, 7]}
              referenceY={{ y: a.brief_targets.top_decile_lift, label: "target 3×" }}
            />
          </ChartFrame>
          <ChartFrame
            title="Calibration error by origin"
            description="ECE needs recent data: with only two earlier waves (origin 412) it is 0.0200, a hair above the 0.02 target."
            provenance="real"
            source="reports/evaluation/rolling_origin_target_a.json"
            summary={`LightGBM ECE is ${lgbmRolling.map((r) => `${fmtDecimal(r.ece, 4)} at day ${r.origin}`).join(", ")}.`}
            table={
              <DataTable
                caption="ECE by origin"
                captionHidden
                dense
                rows={a.rolling}
                rowKey={(r) => `${r.origin}-${r.model}-ece`}
                columns={[
                  { key: "o", header: "Origin", cell: (r) => `day ${r.origin}` },
                  { key: "m", header: "Model", cell: (r) => r.model },
                  { key: "mp", header: "Mean predicted", align: "right", cell: (r) => fmtPct(r.mean_predicted) },
                  { key: "b", header: "Observed rate", align: "right", cell: (r) => fmtPct(r.base_rate) },
                  { key: "ece", header: "ECE", align: "right", cell: (r) => fmtDecimal(r.ece, 4) },
                ]}
              />
            }
          >
            <LineChart
              series={[
                { name: "LightGBM", tone: "a", points: lgbmRolling.map((r) => ({ x: r.origin, y: r.ece })) },
                { name: "Logistic regression", tone: "baseline", dashed: true, marker: "square", points: lrRolling.map((r) => ({ x: r.origin, y: r.ece })) },
              ]}
              xLabel="Origin (relative day)"
              yLabel="ECE"
              xFormat="count"
              yFormat="decimal"
              xTicks={a.rolling_protocol.origins}
              yDomain={[0, 0.06]}
              referenceY={{ y: a.brief_targets.ece, label: "target ≤ 0.02" }}
            />
          </ChartFrame>
        </div>
        <DataTable
          caption="LightGBM by campaign wave (rolling-origin evaluation)"
          rows={waves}
          rowKey={(r) => `${r.origin}-${r.segment}`}
          columns={[
            { key: "w", header: "Wave", cell: (r) => r.segment.replace("wave ", "") },
            { key: "o", header: "Origin", align: "right", cell: (r) => r.origin },
            { key: "n", header: "Offers", align: "right", cell: (r) => fmtCount(r.n) },
            { key: "b", header: "Base rate", align: "right", cell: (r) => fmtPct(r.base_rate) },
            { key: "l", header: "Lift", align: "right", cell: (r) => fmtRatio(r.top_decile_lift) },
            { key: "e", header: "ECE", align: "right", cell: (r) => fmtDecimal(r.ece, 4) },
          ]}
        />
        <p className="text-sm text-muted-foreground">Small TypeB waves (a few hundred offers) give noisy estimates; read them as direction, not precision.</p>
      </Section>

      <Section id="drivers" title="What drives the score" description={`Share of mean |SHAP| on a ${fmtCount(a.shap_sample_rows)}-row test sample. Attribution of the model, not causal effects.`}>
        <ChartFrame
          title="Top 10 features by mean |SHAP| share"
          description="How much of the model's output each feature accounts for, on average."
          provenance="real"
          source={SRC_EVAL}
          summary={`The largest shares are ${a.shap_top.slice(0, 3).map((s) => `${s.feature} (${fmtPct(s.share)})`).join(", ")}.`}
          table={
            <DataTable
              caption="SHAP shares"
              captionHidden
              dense
              rows={a.shap_top}
              rowKey={(s) => s.feature}
              columns={[
                { key: "f", header: "Feature", cell: (s) => <code>{s.feature}</code> },
                { key: "s", header: "Share of mean |SHAP|", align: "right", cell: (s) => fmtPct(s.share) },
              ]}
            />
          }
        >
          <BarListChart data={a.shap_top.map((s) => ({ label: s.feature, value: s.share }))} valueFormat="pct" tone="a" valueLabel="Share" />
        </ChartFrame>
        <Link href="/app/explainability" className="text-sm font-medium text-target-a underline">
          Explainability: contribution semantics and an illustrative explanation
        </Link>
      </Section>

      <Section
        id="premium"
        title="Premium-definition sensitivity (validation fold)"
        description={a.premium.protocol}
      >
        <Caveat title="sensitivity analysis, not test metrics">
          These are validation-fold results; the test fold was not used. Each definition has a different label and base rate,
          so their PR-AUC ratios are not comparable with each other. Products that cannot be price-classified are UNKNOWN,
          not non-premium. Definition A stays official until the owner and mentor decide (D-23).
        </Caveat>
        <DataTable
          caption={`Premium definitions A, B and C (prices from days ${a.premium.price_reference_days[0]}–${a.premium.price_reference_days[1]})`}
          rows={a.premium.rows}
          rowKey={(r) => r.key}
          columns={[
            { key: "k", header: "Definition", cell: (r) => r.key },
            { key: "p", header: "Products flagged", align: "right", cell: (r) => fmtCount(r.products_flagged) },
            { key: "u", header: "Unknown purchase lines", align: "right", cell: (r) => fmtPct(r.unknown_purchase_line_share, 0) },
            { key: "rows", header: "Label rows", align: "right", cell: (r) => fmtCount(r.rows) },
            { key: "pos", header: "Positives", align: "right", cell: (r) => fmtCount(r.positives) },
            { key: "b", header: "Base rate", align: "right", cell: (r) => fmtPct(r.base_rate) },
            { key: "l", header: "Validation lift", align: "right", cell: (r) => (r.validation ? fmtRatio(r.validation.top_decile_lift) : "not modelled") },
          ]}
        />
      </Section>

      <Section id="limits" title="Interpretation and limitations">
        <Prose>
          <ul className="list-disc space-y-2 pl-5">
            <li>The score ranks offers by the likelihood of a private-label purchase in the promoted category. It is a propensity, not an uplift: it does not say what the coupon caused.</li>
            <li>The test fold is {fmtPct(typeA, 1)} TypeA; results for other campaign types are thin.</li>
            <li>The base rate drifts down over time ({fmtPct(a.split.train.base_rate)} train → {fmtPct(a.split.valid.base_rate)} validation → {fmtPct(a.split.test.base_rate)} test). Calibration should be refreshed on recent waves.</li>
            <li>Exposure is campaign-level; a household in a TypeA campaign may not have received every coupon counted.</li>
            <li>The data are a US grocer&apos;s, with relative days and US dollars. The pipeline transfers to Bazaro; these numbers do not.</li>
          </ul>
        </Prose>
      </Section>
    </div>
  );
}
