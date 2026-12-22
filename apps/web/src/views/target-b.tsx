/**
 * The full Target B page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld
 * builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import { Check } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { ChartFrame } from "@/components/charts/chart-frame";
import { ValueTowers } from "@/components/charts/value-towers";
import { CheckList } from "@/components/dashboard/check-list";
import { Finding, Fold } from "@/components/dashboard/finding";
import { Goals } from "@/components/dashboard/goals";
import { PageHeader, Panel, Period, Prose, Section } from "@/components/dashboard/layout";
import { ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { DataTable } from "@/components/tables/data-table";
import { headlineB, targetB } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { featureName } from "@/lib/feature-names";
import { fmtCount, fmtDecimal, fmtPct, fmtRatio, humanise } from "@/lib/format";

const SRC = "reports/evaluation/target_b_report.json (SYNTHETIC test fold)";
const SRC_BUILD = "reports/synthetic/target_b_build_report.json (SYNTHETIC)";
const SIMULATED = <ProvenanceBadge kind="synthetic" />;
const PLANTED: Record<string, string> = {
  log_spend_60: "Spend, 60 days",
  baskets_60: "Shopping trips, 60 days",
  coupon_line_share_180: "Share of items bought with a coupon, 180 days",
  premium_line_share_180: "Own-brand share of items, 180 days",
  recent_membership_offer: "A recent membership offer (SYNTHETIC)",
};
const MODELS: Record<string, string> = { dummy: "Dummy", rule: "Rule: spend", logistic: "Logistic", LightGBM: "LightGBM" };

const ci = (v: [number, number] | null | undefined, f: (x: number) => string) => (v ? `${f(v[0])} – ${f(v[1])}` : "—");

export default function TargetBView() {
  const b = targetB;
  const head = headlineB();
  const g = b.generator;
  const status = Object.entries(b.membership.status_at_end).map(([k, v]) => ({ label: humanise(k), value: v }));
  const passed = b.integrity_checks.filter((c) => c.passed).length;
  const spend = b.behaviour_check.join_rate_by_programme_spend_quartile ?? {};
  const baskets = b.behaviour_check.join_rate_by_programme_basket_quartile ?? {};
  const quarters = Object.keys(spend);
  const days = b.labels.by_scoring_day;
  const layers = Object.entries(b.provenance);
  const made = (v: string) => v.startsWith("SYNTHETIC");

  return (
    <div className="space-y-14">
      <PageHeader
        tone="b"
        eyebrow="Target B, membership signup"
        title="Membership model (SYNTHETIC)"
        badges={<ProvenanceBadge kind="synthetic" />}
        description="Will a household join Bazaro Plus within 90 days? The households are real; the membership programme is simulated."
        meta={
          <>
            <Period>{b.meta.evaluation_period}</Period>
            <span>Generator v{g.version}, seed {g.seed}, model v{b.meta.model_version ?? "—"}</span>
          </>
        }
      />

      <SyntheticBanner>{b.banner.replace(/^SYNTHETIC\.\s*/, "")}</SyntheticBanner>

      <Section id="kpis" title="It finds the pattern the simulation hid" description="Calibrated LightGBM on the SYNTHETIC test fold: how well the pipeline recovers a process we made up.">
        <Panel tone="b">
          <Goals
            tone="b"
            goals={[
              { label: "PR-AUC ÷ base rate", definition: DEFS.prAucRatio, value: fmtRatio(head.test.pr_auc_over_base_rate), share: (head.test.pr_auc_over_base_rate ?? 0) * (head.test.base_rate ?? 0), end: `ceiling ${fmtRatio(1 / (head.test.base_rate ?? 1), 1)}`, note: `SYNTHETIC · 95% CI of PR-AUC ${ci(head.pr_auc_95ci, (x) => fmtDecimal(x))}` },
              { label: "Top-decile lift", definition: DEFS.lift, value: fmtRatio(head.test.top_decile_lift), share: (head.test.top_decile_lift ?? 0) / 10, end: "at most 10×", note: `SYNTHETIC · 95% CI ${ci(head.top_decile_lift_95ci, (x) => fmtRatio(x))}` },
              { label: "ECE", definition: DEFS.ece, value: fmtDecimal(head.test.ece), share: (head.test.ece ?? 0) / 0.04, end: "lower is better", note: `SYNTHETIC · base rate ${fmtPct(head.test.base_rate)}, ${fmtCount(head.test.positives)} of ${fmtCount(head.test.n)} rows` },
            ]}
          />
        </Panel>
        <p className="max-w-3xl text-pretty">
          These numbers are not comparable with Target A: different label, population and base rate, and the label is simulated.
        </p>
      </Section>

      <Finding
        id="data"
        synthetic
        title={`Heavy shoppers join most: ${fmtPct(spend[quarters.at(-1)!], 0)} against ${fmtPct(spend[quarters[0]!], 0)}`}
        text={<p>Households in four equal groups, by how much they spent and how often they came. The height is the share that joined the simulated programme.</p>}
        why="in the simulation, behaviour drives a signup but does not decide it. Real members may behave differently."
        badge={SIMULATED}
        table={
          <DataTable
            caption="Join rate by real programme-period spend and basket quartile (SYNTHETIC outcome)"
            captionHidden
            dense
            rows={quarters}
            rowKey={(q) => q}
            columns={[
              { key: "q", header: "Quartile", cell: (q) => q },
              { key: "s", header: "By spend", align: "right", cell: (q) => fmtPct(spend[q]) },
              { key: "b", header: "By baskets", align: "right", cell: (q) => fmtPct(baskets[q]) },
            ]}
          />
        }
        moreLabel="How many members there are at the end"
        more={
          <ChartFrame
            title={`Membership on day ${g.program.data_end_day}`}
            description={`${fmtCount(b.membership.households)} real households; ${fmtPct(b.membership.joined_share)} joined at some point (SYNTHETIC).`}
            provenance="synthetic"
            source={SRC_BUILD}
            summary={status.map((s) => `${s.label}: ${fmtCount(s.value)}`).join(", ")}
            table={
              <DataTable caption="SYNTHETIC status counts" captionHidden dense rows={status} rowKey={(s) => s.label}
                columns={[{ key: "s", header: "Status", cell: (s) => s.label }, { key: "n", header: "Households", align: "right", cell: (s) => fmtCount(s.value) }]} />
            }
          >
            <BarList data={status} valueFormat="count" tone="b" code={false} />
          </ChartFrame>
        }
      >
        <ValueTowers
          low
          striped
          ground="rose"
          label={`Share of households that joined the simulated programme, by quarter of spend and of trips: from ${fmtPct(spend[quarters[0]!])} in the lowest to ${fmtPct(spend[quarters.at(-1)!])} in the highest by spend.`}
          rows={["By trips", "By spend"]}
          cols={["lowest quarter", "second", "third", "highest quarter"]}
          values={[quarters.map((q) => baskets[q] ?? null), quarters.map((q) => spend[q] ?? null)]}
          unit="pct0"
          notes={["trips", "spend"].map((k) => ["lowest", "second", "third", "highest"].map((q) => `joined, ${q} quarter by ${k}`))}
          more={[0, 1].map(() => quarters.map(() => "SYNTHETIC"))}
        />
      </Finding>

      <Finding
        id="signups"
        synthetic
        title="Signups come in two waves: the launch and a drive"
        text={
          <p>
            Every {g.program.scoring_step_days} days, who joins within the next {b.labels.horizon_days}? The simulation launches on day {g.program.launch_day} and runs a sign-up drive on days {g.drive_window_days[0]} to {g.drive_window_days[1]}.
          </p>
        }
        badge={SIMULATED}
        table={
          <DataTable caption="SYNTHETIC labels by scoring day" captionHidden dense rows={days} rowKey={(d) => String(d.scoring_day)}
            columns={[
              { key: "d", header: "Scoring day", cell: (d) => d.scoring_day },
              { key: "e", header: "Eligible non-members", align: "right", cell: (d) => fmtCount(d.eligible_non_members) },
              { key: "p", header: "Signups in 90 days", align: "right", cell: (d) => fmtCount(d.positives) },
              { key: "r", header: "Rate", align: "right", cell: (d) => fmtPct(d.rate) },
            ]} />
        }
      >
        <ValueTowers
          low
          striped
          ground="rose"
          label={`The SYNTHETIC 90-day signup rate on ${days.length} scoring days: ${fmtPct(days[0]?.rate)} on day ${days[0]?.scoring_day}, ${fmtPct(days.at(-1)?.rate)} on day ${days.at(-1)?.scoring_day}.`}
          rows={[""]}
          cols={days.map((d, i) => (i % 2 ? "" : `${d.scoring_day}`))}
          colsTitle="Scoring day"
          values={[days.map((d) => d.rate)]}
          unit="pct"
          notes={[days.map((d) => `joined within 90 days of day ${d.scoring_day}`)]}
          more={[days.map((d) => `${fmtCount(d.positives)} of ${fmtCount(d.eligible_non_members)} households, SYNTHETIC`)]}
        />
      </Finding>

      <Finding
        id="models"
        synthetic
        title="Twice as good as chance, and no clear winner"
        text={
          <p>
            How much likelier the top tenth of each model&apos;s list is to join. The ranges overlap: on {fmtCount(b.folds.test?.unique_positive_households)} positive households no learner is clearly best.
          </p>
        }
        badge={SIMULATED}
        table={
          <>
            <DataTable
              caption="SYNTHETIC test fold: baseline, rule, logistic regression and LightGBM"
              captionHidden
              dense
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
            <p className="p-4 text-muted-foreground">
              Household-cluster bootstrap with {head.bootstrap_replicates ?? "—"} replicates. Fold sizes (SYNTHETIC): train {fmtCount(b.folds.train?.rows)} rows, validation {fmtCount(b.folds.valid?.rows)}, test {fmtCount(b.folds.test?.rows)}, with
              90-day embargo gaps between folds.
            </p>
          </>
        }
      >
        <ValueTowers
          low
          striped
          ground="rose"
          label={`Top-decile lift on the SYNTHETIC test fold: ${b.results.map((r) => `${r.display} ${fmtRatio(r.test.top_decile_lift)}`).join(", ")}.`}
          rows={[""]}
          cols={b.results.map((r) => MODELS[r.display.split(/[ :]/)[0]!] ?? r.display)}
          values={[b.results.map((r) => r.test.top_decile_lift ?? null)]}
          unit="ratio"
          level={{ at: 1, text: "random 1×" }}
          notes={[b.results.map((r) => `lift, ${r.display}`)]}
          more={[b.results.map((r) => (r.top_decile_lift_95ci ? `95% CI ${ci(r.top_decile_lift_95ci, (x) => fmtRatio(x))}, SYNTHETIC` : "SYNTHETIC"))]}
        />
      </Finding>

      <Section id="drivers" title="Trips and coupon use were planted, and the model finds them">
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
          <ChartFrame
            title="What was planted"
            description="The weights we gave the simulation (log-odds)."
            provenance="synthetic"
            source={SRC_BUILD}
            summary={g.drivers.map((d) => `${PLANTED[d.driver] ?? d.driver} ${fmtDecimal(d.coefficient, 2)}`).join(", ")}
            table={
              <DataTable caption="Generator drivers (log-odds coefficients, SYNTHETIC)" captionHidden dense rows={g.drivers} rowKey={(d) => d.driver}
                columns={[
                  { key: "n", header: "Driver", cell: (d) => PLANTED[d.driver] ?? d.driver },
                  { key: "d", header: "Name in the code", cell: (d) => <code>{d.driver}</code> },
                  { key: "c", header: "Coefficient", align: "right", cell: (d) => fmtDecimal(d.coefficient, 2) },
                ]} />
            }
          >
            <BarList data={[...g.drivers].sort((x, y) => y.coefficient - x.coefficient).map((d) => ({ label: PLANTED[d.driver] ?? d.driver, value: d.coefficient }))} valueFormat="decimal2" tone="b" code={false} />
          </ChartFrame>
          <ChartFrame
            title="What the model found"
            description="Share of LightGBM's total split gain, top 10 inputs (SYNTHETIC)."
            provenance="synthetic"
            source={SRC}
            summary={`The top features are ${b.gain_share_top10.slice(0, 3).map((x) => `${featureName(x.feature)} (${fmtPct(x.share)})`).join(", ")}.`}
            table={
              <DataTable caption="Gain shares" captionHidden dense rows={b.gain_share_top10} rowKey={(x) => x.feature}
                columns={[
                  { key: "n", header: "Input", cell: (x) => featureName(x.feature) },
                  { key: "f", header: "Name in the code", cell: (x) => <code>{x.feature}</code> },
                  { key: "s", header: "Gain share", align: "right", cell: (x) => fmtPct(x.share) },
                ]} />
            }
          >
            <BarList data={b.gain_share_top10.map((x) => ({ label: featureName(x.feature), value: x.share }))} valueFormat="pct" tone="b" code={false} />
          </ChartFrame>
        </div>
      </Section>

      <Section id="why" title="What is real here, and what is made up">
        <div className="grid gap-5 md:grid-cols-2">
          {([["Real, from dunnhumby", layers.filter(([, v]) => !made(v)), false], ["Simulated by us (SYNTHETIC)", layers.filter(([, v]) => made(v)), true]] as const).map(([name, items, simulated]) => (
            <Panel key={name} tone={simulated ? "b" : "a"} className="space-y-4">
              <h3 className="text-xl font-extrabold">{name}</h3>
              <ul className="flex flex-wrap gap-2.5">
                {items.map(([k, v]) => (
                  <li key={k} className={simulated ? "rounded-xl border-2 border-dashed border-target-b bg-target-b-tint px-3 py-1.5 font-semibold text-target-b-deep" : "rounded-xl border-2 border-target-a bg-target-a-tint px-3 py-1.5 font-semibold"}>
                    {humanise(k)}
                    {/only/.test(v) ? <span className="block text-sm font-normal">{v.split("; ")[1]}</span> : null}
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
        <p className="max-w-3xl text-pretty">
          No public retail data records a membership programme, and the mentor confirmed that real Bazaro membership data will not be provided. So a programme is simulated on the same 2,500 households.
        </p>
        <Fold label="How the simulation works" big always>
          <Panel tone="b" className="mt-4" >
            <dl id="generator" className="grid scroll-mt-20 gap-x-6 gap-y-2.5 sm:grid-cols-[10rem_1fr]">
              <dt className="font-semibold">Programme</dt>
              <dd>{g.program.name}: launches on day {g.program.launch_day}; weekly join checks to day {g.program.data_end_day}</dd>
              <dt className="font-semibold">Join chance</dt>
              <dd>depends on real recent spend, trips, coupon use and own-brand share, plus synthetic offers, a hidden household taste and chance; members never re-join</dd>
              <dt className="font-semibold">Eligibility</dt>
              <dd>at least {g.eligibility.min_baskets} baskets in the last {g.eligibility.window_days} days, not currently a member</dd>
              <dt className="font-semibold">Scoring days</dt>
              <dd>every {g.program.scoring_step_days} days; the label is a signup in [s, s + {b.labels.horizon_days}), always with its full window</dd>
              <dt className="font-semibold">Offers</dt>
              <dd>
                from day {g.offers.first_day}, every {g.offers.cadence_days} days, to a random {fmtPct(g.offers.share, 0)} of eligible non-members ({fmtCount(b.offers.offers_sent)} offers to{" "}
                {fmtCount(b.offers.households_offered)} households); each raises the join log-odds for {g.offer_window_days} days
              </dd>
              <dt className="font-semibold">Hidden taste</dt>
              <dd>household random effect, standard deviation {g.hidden_taste_sd} (invisible to every feature)</dd>
              <dt className="font-semibold">Timing</dt>
              <dd>launch boost {g.launch_boost}; sign-up drive on days {g.drive_window_days[0]}–{g.drive_window_days[1]} (+{g.drive_boost})</dd>
            </dl>
          </Panel>
        </Fold>
      </Section>

      <Section id="checks" title={`${passed} of ${b.integrity_checks.length} integrity checks passed`} description="They run on every build, and any violation stops it. Each has a unit test that breaks the data on purpose.">
        <Panel className="space-y-5">
          <p aria-hidden className="flex flex-wrap gap-2">
            {b.integrity_checks.map((c) => (
              <span key={c.check} title={c.check} className={c.passed ? "grid size-9 place-items-center rounded-lg bg-success-tint text-success" : "grid size-9 place-items-center rounded-lg bg-danger-tint text-danger"}>
                <Check strokeWidth={3} className="size-5" />
              </span>
            ))}
          </p>
          <Fold label="Read all of them" always>
            <div className="mt-3 space-y-4">
              <CheckList checks={b.integrity_checks} />
              <p className="text-muted-foreground">
                Leakage audit: features were unchanged when every row on or after the cutoff was altered, at cutoffs{" "}
                {b.leakage_audit.map((l) => `${l.cutoff} (${l.invariant ? "invariant" : "CHANGED"})`).join(", ")}.
              </p>
            </div>
          </Fold>
        </Panel>
      </Section>

      <Section id="limits" title="What it cannot tell you">
        <Fold label="Five limits to keep in mind" big always>
          <Prose className="mt-4">
            <ul className="list-disc space-y-2 pl-5">
              <li>The process is invented. The coefficients are plausible choices, not estimates from a real programme.</li>
              <li>The features overlap with the generator&apos;s inputs by design, so a good score shows the pipeline works, not that real signups are predictable.</li>
              <li>Joining does not change a household&apos;s later shopping, because the transactions are fixed and real.</li>
              <li>One seed ({g.seed}); other seeds give the same process with different households joining.</li>
              <li>The eligibility rule is a simulation choice, not a Bazaro business rule.</li>
            </ul>
          </Prose>
        </Fold>
      </Section>
    </div>
  );
}
