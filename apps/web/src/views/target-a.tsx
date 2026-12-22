/**
 * The full Target A page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld
 * builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import { BarList } from "@/components/charts/bar-list";
import { ChartFrame } from "@/components/charts/chart-frame";
import { ColumnChart, LineChart } from "@/components/charts/charts";
import { ShareBar } from "@/components/charts/share-bar";
import { ValueTowers } from "@/components/charts/value-towers";
import { Finding, Fold } from "@/components/dashboard/finding";
import { Goals } from "@/components/dashboard/goals";
import { Hundred } from "@/components/dashboard/hundred";
import { PageHeader, Panel, Period, Prose, Section } from "@/components/dashboard/layout";
import { Tenths } from "@/components/model/tenths";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { DataTable } from "@/components/tables/data-table";
import { ArrowLink } from "@/components/ui/arrow-link";
import { targetA } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { featureName } from "@/lib/feature-names";
import { fmtCount, fmtDayRange, fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";

const SRC_EVAL = "reports/evaluation/model_evaluation.json (test fold)";
const SRC_ROLLING = "reports/evaluation/rolling_origin_target_a.json";
const REAL = <ProvenanceBadge kind="real" />;
const words = ["None", "One", "Two", "All three"];

export default function TargetAView() {
  const a = targetA;
  const head = a.models_test.find((m) => m.key === "lightgbm_calibrated")!;
  const test = a.split.test;
  const goal = a.brief_targets;
  const ceiling = 1 / (head.base_rate ?? 1);
  const met = [(head.pr_auc_over_base_rate ?? 0) >= goal.pr_auc_over_base_rate, (head.top_decile_lift ?? 0) >= goal.top_decile_lift, (head.ece ?? 1) <= goal.ece];
  const typeA = a.test_campaign_type_share.TypeA ?? null;

  const origins = (model: string) => a.rolling.filter((r) => r.model === model);
  const [lgbm, lr] = [origins("LightGBM"), origins("logistic")];
  const waves = (model: string) => a.rolling_segments.filter((r) => r.model === model && r.segment.startsWith("wave day"));
  const campaigns = waves("LightGBM").map((w) => {
    const [, day, type] = w.segment.match(/day (\d+) \((\w+)\)/)!;
    return { ...w, day: day!, type: type!, logistic: waves("logistic").find((l) => l.segment === w.segment && l.origin === w.origin)?.top_decile_lift ?? null };
  });
  const beat = campaigns.filter((w) => (w.top_decile_lift ?? 0) >= goal.top_decile_lift).length;
  const large = campaigns.filter((w) => (w.n ?? 0) > 50_000).map((w) => w.top_decile_lift ?? 0);

  const [prior, fresh] = [a.segments.find((s) => /^Prior/.test(s.display))!, a.segments.find((s) => /^New/.test(s.display))!];
  const capture = [{ x: 0, y: 0 }, ...a.deciles.map((d) => ({ x: d.decile * 10, y: d.cum_capture }))];
  const reliability = a.reliability.filter((r) => r.n > 0 && r.mean_predicted !== null && r.observed_rate !== null);

  return (
    <div className="space-y-14">
      <PageHeader
        tone="a"
        eyebrow="Target A, premium trade-up"
        title="Own-brand model"
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description={a.definition.question}
        meta={
          <>
            <Period>Test fold: exposure {fmtDayRange(test.min_cutoff, test.max_cutoff)}, outcomes to day {test.outcome_days[1]}</Period>
            <span>Model v{a.meta.model_version ?? "—"}, calibrated LightGBM ({a.lightgbm_trees} trees)</span>
          </>
        }
      />

      <Section id="kpis" title={`${words[met.filter(Boolean).length]} goals of the brief are met`} description="Measured on campaigns the model had never seen.">
        <Panel>
          <Goals
            tone="a"
            goals={[
              { label: "PR-AUC ÷ base rate", definition: DEFS.prAucRatio, value: fmtRatio(head.pr_auc_over_base_rate), share: (head.pr_auc_over_base_rate ?? 0) / ceiling, goal: { share: goal.pr_auc_over_base_rate / ceiling, text: `≥ ${goal.pr_auc_over_base_rate}×`, met: met[0]! }, end: `ceiling ${fmtRatio(ceiling, 1)}` },
              { label: "Top-decile lift", definition: DEFS.lift, value: fmtRatio(head.top_decile_lift), share: (head.top_decile_lift ?? 0) / 10, goal: { share: goal.top_decile_lift / 10, text: `≥ ${goal.top_decile_lift}×`, met: met[1]! }, end: "at most 10×" },
              { label: "ECE", definition: DEFS.ece, value: fmtDecimal(head.ece), share: (head.ece ?? 0) / (goal.ece * 2), goal: { share: 0.5, text: `≤ ${goal.ece}`, met: met[2]! }, end: "lower is better" },
            ]}
          />
        </Panel>
        <Caveat title={`${fmtPct(typeA, 1)} of the test fold is TypeA`}>
          The test fold is almost entirely one TypeA campaign wave. These metrics are strong evidence for TypeA campaigns and
          weak evidence for TypeB or TypeC campaigns. The check on earlier waves below adds two more.
        </Caveat>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Caveat level="note" title="the premium definition is not decided">{a.definition.premium_status}</Caveat>
          <Caveat level="note" title="exposure">{a.definition.exposure_note}</Caveat>
        </div>
        <Fold label="What exactly is predicted" big always>
          <Panel className="mt-4">
            <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-[10rem_1fr]">
              <dt className="font-semibold">Outcome</dt>
              <dd>{a.definition.outcome_proxy}</dd>
              <dt className="font-semibold">Outcome window</dt>
              <dd>
                <code>{a.definition.window}</code>, {a.definition.window_note}
              </dd>
              <dt className="font-semibold">One row is</dt>
              <dd>{a.definition.grain}</dd>
              <dt className="font-semibold">Observations</dt>
              <dd>
                {fmtCount(a.label_stats.observations)} offers, {fmtCount(a.label_stats.positives)} positive ({fmtPct(a.label_stats.base_rate)});{" "}
                {a.label_stats.unique_campaigns} campaigns, {a.label_stats.unique_commodities} categories
              </dd>
              <dt className="font-semibold">Test fold</dt>
              <dd>
                {fmtCount(head.positives)} of {fmtCount(head.n)} offers ended in a purchase: a base rate of {fmtPct(head.base_rate)}
              </dd>
              <dt className="font-semibold">Left out</dt>
              <dd>
                {fmtCount(a.label_stats.censored_excluded)} offers whose 30-day window runs past the last data day ({a.label_stats.max_day})
              </dd>
            </dl>
            <div className="mt-6">
              <ShareBar label="Test offers by campaign type" parts={Object.entries(a.test_campaign_type_share).map(([name, share]) => ({ name, share: share ?? 0 }))} />
            </div>
          </Panel>
        </Fold>
      </Section>

      <Finding
        id="ranking"
        title={`The top tenth of the list holds ${fmtPct(a.deciles[0]?.cum_capture, 0)} of all purchases`}
        text={<p>The model sorts the test offers by score. Each tower is a tenth of that list. A random tenth would hold 10%.</p>}
        badge={REAL}
        table={
          <DataTable
            caption="Lift and capture by tenth of the ranked test offers"
            captionHidden
            dense
            rows={a.deciles}
            rowKey={(d) => String(d.decile)}
            columns={[
              { key: "d", header: "Tenth", cell: (d) => d.decile },
              { key: "n", header: "Offers", align: "right", cell: (d) => fmtCount(d.n) },
              { key: "p", header: "Purchases", align: "right", cell: (d) => fmtCount(d.positives) },
              { key: "r", header: "Hit rate", align: "right", cell: (d) => fmtPct(d.positive_rate) },
              { key: "l", header: "Lift", align: "right", cell: (d) => fmtRatio(d.lift) },
              { key: "c", header: "Cumulative capture", align: "right", cell: (d) => fmtPct(d.cum_capture) },
            ]}
          />
        }
        moreLabel="Compare the four models, and see the curves"
        more={
          <>
            <ChartFrame
              title="Top-decile lift by model"
              description="Same rows, same label. LightGBM ranks a little better than logistic regression and is clearly better calibrated."
              provenance="real"
              source={SRC_EVAL}
              summary={a.models_test.map((m) => `${m.display}: lift ${fmtRatio(m.top_decile_lift)}`).join(", ")}
              table={
                <DataTable
                  caption="Target A models on the out-of-time test fold"
                  captionHidden
                  dense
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
              }
            >
              <ColumnChart
                data={a.models_test.map((m) => ({ x: m.display.replace(/ \(.*/, "") + (m.key === "lightgbm" ? ", raw" : ""), y: m.top_decile_lift ?? 0 }))}
                xLabel="Model"
                yLabel="Top-decile lift"
                yFormat="ratio"
                tone="a"
                reference={{ y: goal.top_decile_lift, label: `goal ${goal.top_decile_lift}×` }}
              />
            </ChartFrame>
            <ChartFrame
              title="Cumulative capture"
              description="Share of all purchases reached by going further down the list."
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
                  { name: "Random targeting", tone: "baseline", dotted: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 100, y: 1 }] },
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
                description="Interpolated precision at each recall level; the thin line is the base rate."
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
              title="Can the probabilities be trusted?"
              description="Predicted against observed, in 10 equal-width bins. On the dotted line means well calibrated."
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
                  { name: "Perfect calibration", tone: "baseline", dotted: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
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
          </>
        }
      >
        <Tenths deciles={a.deciles} base={head.base_rate ?? 0} />
      </Finding>

      <Finding
        id="rolling"
        title={`${beat} of ${campaigns.length} campaign waves beat the goal of ${goal.top_decile_lift}×`}
        text={
          <p>
            Retrained at three points in time and tested on what came next. The three big waves reach {fmtRatio(Math.min(...large), 1)} to {fmtRatio(Math.max(...large), 1)}.
          </p>
        }
        why="small waves of a few hundred offers swing up and down by chance. Read them as direction, not precision."
        badge={REAL}
        table={
          <DataTable
            caption="Lift by campaign wave (rolling-origin evaluation)"
            captionHidden
            dense
            rows={campaigns}
            rowKey={(r) => `${r.origin}-${r.segment}`}
            columns={[
              { key: "w", header: "Wave", className: "min-w-[8.5rem]", cell: (r) => r.segment.replace("wave ", "") },
              { key: "o", header: "Origin", align: "right", cell: (r) => r.origin },
              { key: "n", header: "Offers", align: "right", cell: (r) => fmtCount(r.n) },
              { key: "b", header: "Base rate", align: "right", cell: (r) => fmtPct(r.base_rate) },
              { key: "l", header: "LightGBM lift", align: "right", cell: (r) => fmtRatio(r.top_decile_lift) },
              { key: "lr", header: "Logistic lift", align: "right", cell: (r) => fmtRatio(r.logistic) },
              { key: "e", header: "LightGBM ECE", align: "right", cell: (r) => fmtDecimal(r.ece, 4) },
            ]}
          />
        }
        moreLabel="Lift and calibration at each point in time"
        more={
          <>
            <ChartFrame
              title="Top-decile lift by origin"
              description="Each point evaluates the campaigns from that origin to the next."
              provenance="real"
              source={SRC_ROLLING}
              summary={`LightGBM lift ranges from ${fmtRatio(Math.min(...lgbm.map((r) => r.top_decile_lift ?? 99)))} to ${fmtRatio(Math.max(...lgbm.map((r) => r.top_decile_lift ?? 0)))} and beats logistic regression at every origin.`}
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
                  { name: "LightGBM", tone: "a", points: lgbm.map((r) => ({ x: r.origin, y: r.top_decile_lift })) },
                  { name: "Logistic regression", tone: "baseline", dotted: true, marker: "square", points: lr.map((r) => ({ x: r.origin, y: r.top_decile_lift })) },
                ]}
                xLabel="Origin (relative day)"
                yLabel="Top-decile lift"
                xFormat="count"
                yFormat="ratio"
                xTicks={a.rolling_protocol.origins}
                yDomain={[0, 8]}
                referenceY={{ y: goal.top_decile_lift, label: `goal ${goal.top_decile_lift}×` }}
              />
            </ChartFrame>
            <ChartFrame
              title="Calibration error by origin"
              description="ECE needs recent data: with only two earlier waves (origin 412) it is 0.0200, a hair above the 0.02 target."
              provenance="real"
              source={SRC_ROLLING}
              summary={`LightGBM ECE is ${lgbm.map((r) => `${fmtDecimal(r.ece, 4)} at day ${r.origin}`).join(", ")}.`}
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
                  { name: "LightGBM", tone: "a", points: lgbm.map((r) => ({ x: r.origin, y: r.ece })) },
                  { name: "Logistic regression", tone: "baseline", dotted: true, marker: "square", points: lr.map((r) => ({ x: r.origin, y: r.ece })) },
                ]}
                xLabel="Origin (relative day)"
                yLabel="ECE"
                xFormat="count"
                yFormat="decimal"
                xTicks={a.rolling_protocol.origins}
                yDomain={[0, 0.06]}
                referenceY={{ y: goal.ece, label: `target ≤ ${goal.ece}` }}
              />
            </ChartFrame>
            <p className="wide max-w-3xl">
              Each time the model learned only from offers whose outcome window {a.rolling_protocol.outcome_window_days.split(" (")[0]} had closed before the origin, with fixed settings. Calibration: {a.rolling_protocol.calibration}.
            </p>
          </>
        }
      >
        <ValueTowers
          low
          ground="lilac"
          label={`Top-decile lift of both models in ${campaigns.length} campaign waves. LightGBM: ${campaigns.map((w) => `day ${w.day} ${fmtRatio(w.top_decile_lift, 1)}`).join(", ")}.`}
          rows={["Logistic", "LightGBM"]}
          cols={campaigns.map((w) => `${w.type.replace("Type", "")} ${w.day}`)}
          colsTitle="Campaign type and first day"
          values={[campaigns.map((w) => w.logistic), campaigns.map((w) => w.top_decile_lift)]}
          unit="ratio"
          level={{ at: goal.top_decile_lift, text: `goal ${goal.top_decile_lift}×` }}
          notes={["Logistic regression", "LightGBM"].map((m) => campaigns.map((w) => `${m}, ${w.type} campaign from day ${w.day}`))}
          more={[0, 1].map(() => campaigns.map((w) => `${fmtCount(w.n)} offers`))}
          marks={false}
        />
      </Finding>

      <Section id="segments" title="Most of the lift comes from people who already buy it">
        <Panel className="space-y-6">
          <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            <Hundred share={prior.lightgbm?.base_rate ?? 0} title="Bought this own brand before">
              <strong>{fmtPct(prior.lightgbm?.base_rate)}</strong> of these {fmtCount(prior.lightgbm?.n)} offers ended in a purchase.
            </Hundred>
            <Hundred share={fresh.lightgbm?.base_rate ?? 0} title="New to it">
              <strong>{fmtPct(fresh.lightgbm?.base_rate)}</strong> of these {fmtCount(fresh.lightgbm?.n)} offers did.
            </Hundred>
          </div>
          <p className="max-w-3xl">
            <strong>What it means:</strong> a score that finds habitual buyers is a propensity score, not evidence that a coupon changes behaviour.
          </p>
          <Fold label="Five groups, both models" always>
            <div className="mt-3">
              <DataTable
                caption="Target A test-fold segments: calibrated logistic regression against calibrated LightGBM"
                rows={a.segments}
                rowKey={(r) => r.key}
                columns={[
                  { key: "s", header: "Segment", className: "min-w-[9rem]", cell: (r) => r.display },
                  { key: "n", header: "Offers", align: "right", cell: (r) => fmtCount(r.lightgbm?.n) },
                  { key: "b", header: "Base rate", align: "right", cell: (r) => fmtPct(r.lightgbm?.base_rate) },
                  { key: "lp", header: "PR-AUC (LR / LGBM)", align: "right", cell: (r) => `${fmtDecimal(r.logistic?.pr_auc)} / ${fmtDecimal(r.lightgbm?.pr_auc)}` },
                  { key: "ll", header: "Lift (LR / LGBM)", align: "right", cell: (r) => `${fmtRatio(r.logistic?.top_decile_lift)} / ${fmtRatio(r.lightgbm?.top_decile_lift)}` },
                  { key: "le", header: "ECE (LR / LGBM)", align: "right", cell: (r) => `${fmtDecimal(r.logistic?.ece)} / ${fmtDecimal(r.lightgbm?.ece)}` },
                ]}
              />
              <p className="mt-3 max-w-3xl text-muted-foreground">New households still rank above random, but on a base rate near 1% their PR-AUC is low.</p>
            </div>
          </Fold>
        </Panel>
      </Section>

      <Section id="drivers" title="It listens to own-brand habit first" description="Share of the model's output each input accounts for, on average. This explains the model; it does not say what causes a purchase.">
        <ChartFrame
          title="Top 10 features by mean |SHAP| share"
          description={`From a sample of ${fmtCount(a.shap_sample_rows)} test offers. "Here" means the category of the offer.`}
          provenance="real"
          source={SRC_EVAL}
          summary={`The largest shares are ${a.shap_top.slice(0, 3).map((s) => `${featureName(s.feature)} (${fmtPct(s.share)})`).join(", ")}.`}
          table={
            <DataTable
              caption="SHAP shares"
              captionHidden
              dense
              rows={a.shap_top}
              rowKey={(s) => s.feature}
              columns={[
                { key: "n", header: "Input", cell: (s) => featureName(s.feature) },
                { key: "f", header: "Name in the code", cell: (s) => <code>{s.feature}</code> },
                { key: "s", header: "Share of mean |SHAP|", align: "right", cell: (s) => fmtPct(s.share) },
              ]}
            />
          }
        >
          <BarList data={a.shap_top.map((s) => ({ label: featureName(s.feature), value: s.share }))} valueFormat="pct" tone="a" code={false} />
        </ChartFrame>
        <ArrowLink href="/app/explainability" tone="a">What drives a score, step by step</ArrowLink>
      </Section>

      <Finding
        id="premium"
        title="What counts as premium is still an open decision"
        text={<p>Own brand is today&apos;s stand-in. The stricter price-based definitions, B and C, leave far fewer purchases to learn from.</p>}
        badge={REAL}
        table={
          <DataTable
            caption={`Premium definitions A, B and C (prices from days ${a.premium.price_reference_days[0]}–${a.premium.price_reference_days[1]})`}
            captionHidden
            dense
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
        }
      >
        <div className="space-y-5">
          <ValueTowers
            low
            ground="mint"
            label={`Share of offers that would count as a success under each premium definition: ${a.premium.rows.map((r) => `${r.key} ${fmtPct(r.base_rate)}`).join(", ")}.`}
            rows={[""]}
            cols={a.premium.rows.map((r) => r.key.replace("private label", "own brand"))}
            values={[a.premium.rows.map((r) => r.base_rate)]}
            unit="pct"
            notes={[a.premium.rows.map((r) => `of offers count as a success under definition ${r.key}`)]}
            more={[a.premium.rows.map((r) => `${fmtCount(r.products_flagged)} products${r.validation ? `, validation lift ${fmtRatio(r.validation.top_decile_lift)}` : ""}`)]}
          />
          <div className="px-4 sm:px-0">
            <Caveat level="note" title="sensitivity analysis, not test metrics">
              These are validation-fold results; the test fold was not used. Each definition has a different label and base rate,
              so their PR-AUC ratios are not comparable with each other. Products that cannot be price-classified are UNKNOWN,
              not non-premium. Definition A stays official until the owner and mentor decide (D-23).
            </Caveat>
          </div>
        </div>
      </Finding>

      <Section id="limits" title="What it cannot tell you">
        <Fold label="Five limits to keep in mind" big always>
          <Prose className="mt-4">
            <ul className="list-disc space-y-2 pl-5">
              <li>The score is a propensity, not an uplift: it does not say what the coupon caused.</li>
              <li>The test fold is {fmtPct(typeA, 1)} TypeA; results for other campaign types are thin.</li>
              <li>The base rate drifts down over time ({fmtPct(a.split.train.base_rate)} train, {fmtPct(a.split.valid.base_rate)} validation, {fmtPct(a.split.test.base_rate)} test). Calibration should be refreshed on recent waves.</li>
              <li>Exposure is campaign-level; a household in a TypeA campaign may not have received every coupon counted.</li>
              <li>The data are a US grocer&apos;s, with relative days and US dollars. The pipeline transfers to Bazaro; these numbers do not.</li>
            </ul>
          </Prose>
        </Fold>
      </Section>
    </div>
  );
}
