import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FoldTimeline } from "@/components/diagrams/fold-timeline";
import { Caveat, ExternalStudyNote, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { Contents } from "@/components/shell/section-links";
import { DataTable } from "@/components/tables/data-table";
import { ArrowLink } from "@/components/ui/arrow-link";
import { WithheldNotice } from "@/components/provenance/withheld";
import { headlineA, headlineB, targetA, targetB, uplift, WITHHELD } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";

export const metadata: Metadata = {
  title: "Methodology",
  description: "How the Bazaro propensity prototype defines its targets, splits time, calibrates scores, explains them, and where its evidence stops.",
};

const TOC = [
  ["problem", "Business problem and the two targets"],
  ["target-a", "Target A: labels, windows and features"],
  ["target-b", "Target B: the synthetic membership programme"],
  ["splits", "Time, censoring and validation"],
  ["premium", "What counts as premium"],
  ["models", "Models, baselines and calibration"],
  ["metrics", "Metrics"],
  ["explanations", "Explanations"],
  ["uplift", "Propensity is not uplift"],
  ["transfer", "Transfer limits"],
] as const;

/** One topic: its text in a reading column, and beside it (under it on narrow screens) what is worth finding at a glance. */
function Topic({ id, title, aside, wide = false, children }: { id: string; title: string; aside?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-20 grid-cols-1 gap-x-14 gap-y-5 border-t border-foreground pb-14 pt-5 @min-[56rem]:grid-cols-[minmax(0,40rem)_minmax(0,1fr)]"
    >
      <h2 id={`${id}-title`} className="text-2xl font-semibold sm:text-[1.75rem] @min-[56rem]:col-span-2">
        {title}
      </h2>
      <div className={wide ? "min-w-0 space-y-5 leading-relaxed @min-[56rem]:col-span-2" : "min-w-0 space-y-5 leading-relaxed"}>{children}</div>
      {aside ? <div className="min-w-0 space-y-4 text-sm">{aside}</div> : null}
    </section>
  );
}

function Facts({ items }: { items: (readonly [string, ReactNode])[] }) {
  return (
    <dl className="border-b border-border-subtle">
      {items.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 border-t border-border-subtle py-2">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function MethodologyPage() {
  // In public builds every dunnhumby- or X5-derived value is withheld; v() shows a plain phrase instead.
  const v = (full: () => ReactNode, alt: ReactNode): ReactNode => (WITHHELD ? alt : full());
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <header className="max-w-3xl space-y-4 pb-12">
        <p className="eyebrow text-muted-foreground">Methodology</p>
        <h1 className="text-4xl font-semibold leading-[1.04] tracking-[-0.02em] sm:text-6xl">How the evidence is built, and where it stops</h1>
        <p className="text-lg text-muted-foreground">
          Definitions, time handling, calibration and explanation for both targets. The caveats are part of the method, so they
          are written out here rather than hidden.
        </p>
        <div className="flex flex-wrap gap-2">
          <ProvenanceBadge kind="real" detail="Target A" />
          <ProvenanceBadge kind="synthetic" detail="Target B" />
          <ProvenanceBadge kind="external" detail="X5 uplift" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <Contents items={TOC} />

        <article className="@container min-w-0">
          {WITHHELD ? <div className="pb-10"><WithheldNotice /></div> : null}
          <Topic
            id="problem"
            title="Business problem and the two targets"
            aside={
              <Facts
                items={[
                  ["Target A", <span key="a" className="flex flex-wrap items-center gap-2">30-day window <ProvenanceBadge kind="real" /></span>],
                  ["Target B", <span key="b" className="flex flex-wrap items-center gap-2">90-day window <ProvenanceBadge kind="synthetic" /></span>],
                ]}
              />
            }
          >
            <p>
              Blanket promotions treat every household the same. A propensity model ranks households by how likely they are to do
              something, so a limited budget can go where it is most likely to be used. The project has two separate objectives:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Target A (REAL):</strong> {v(() => targetA.definition.question, "will a household buy a private-label product in the promoted category within 30 days of coupon exposure?")}</li>
              <li><strong>Target B (SYNTHETIC):</strong> will an eligible non-member join a membership programme within 90 days? The programme is simulated.</li>
            </ul>
            <p>Their results are reported separately and never combined into one score.</p>
          </Topic>

          <Topic
            id="target-a"
            title="Target A: labels, windows and features"
            aside={
              <>
                {v(() => (
                  <Facts
                    items={[
                      ["Observations", fmtCount(targetA.label_stats.observations)],
                      ["Positive", fmtPct(targetA.label_stats.base_rate)],
                      ["Campaigns", targetA.label_stats.unique_campaigns],
                      ["Categories", targetA.label_stats.unique_commodities],
                    ]}
                  />
                ), null)}
                <Caveat level="note" title="campaign-level exposure">Exposure is campaign-level: a household in a TypeA campaign may not have received every coupon counted.</Caveat>
              </>
            }
          >
            <p>
              One observation is a <strong>{v(() => targetA.definition.grain, "household × campaign × promoted category")}</strong>: a household exposed to a coupon campaign, for each category
              the campaign promotes with private-label coupons{v(() => <> ({fmtCount(targetA.label_stats.observations)} observations)</>, null)}. The exposure day is
              the cutoff <code>C</code>.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Outcome window</strong> <code>[C, C+30)</code>: the exposure day C through day C+29. The label is 1 if the household buys a private-label product in the category in that window.</li>
              <li><strong>Features</strong> use only days before <code>C</code>, over 90-day and 365-day lookbacks and all prior history. A real-data audit changed every row on or after the cutoff and the features did not change.</li>
              <li><strong>Censoring:</strong> {v(() => <>{fmtCount(targetA.label_stats.censored_excluded)} offers</>, "Offers")} whose window would run past the last data day{v(() => <> ({targetA.label_stats.max_day})</>, null)} are excluded, so every label has its full 30 days.</li>
            </ul>
          </Topic>

          <Topic
            id="target-b"
            title="Target B: the synthetic membership programme"
            aside={
              <>
                <SyntheticBanner compact>Membership events, offers, signups, cancellations and labels are generated. Households and their shopping are real.</SyntheticBanner>
                {v(() => (
                  <Facts
                    items={[
                      ["Launch", `day ${targetB.generator.program.launch_day}`],
                      ["Scored", `every ${targetB.generator.program.scoring_step_days} days`],
                      ["Window", `${targetB.labels.horizon_days} days`],
                      ["Generator", `v${targetB.generator.version}, seed ${targetB.generator.seed}`],
                    ]}
                  />
                ), null)}
              </>
            }
          >
            <p>
              The programme launches on day {v(() => targetB.generator.program.launch_day, "120")}. Every {v(() => targetB.generator.program.scoring_step_days, "28")} days, each
              eligible non-member (at least {v(() => targetB.generator.eligibility.min_baskets, "2")} baskets in the last {v(() => targetB.generator.eligibility.window_days, "90")} days) is
              scored; the label is a signup in <code>[s, s + 90)</code>, with full follow-up required. Members never
              re-join. The generator has a fixed seed; assumptions are in{" "}
              <code>docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md</code>.
            </p>
            <p>
              A model that recovers the generator&apos;s drivers shows the pipeline works. It says nothing about how real customers join a real
              programme: the process is invented, the features overlap with the generator&apos;s inputs by design, and joining does not change the
              (fixed, real) shopping history.
            </p>
          </Topic>

          <Topic id="splits" title="Time, censoring and validation">
            <p>
              <strong>Target A</strong> is split chronologically by campaign start day: earliest campaigns for training, the next for validation, the latest for test{v(() => <> (train up to day {targetA.split.train.max_cutoff}, validation days {targetA.split.valid.min_cutoff}–{targetA.split.valid.max_cutoff}, test days {targetA.split.test.min_cutoff}–{targetA.split.test.max_cutoff})</>, null)}. The split is <strong>purged</strong>: a row
              trains or calibrates only if its 30-day outcome window has closed before the next fold&apos;s first scoring day{v(() => <> ({fmtCount(targetA.purge.train?.purged_rows)} training and {fmtCount(targetA.purge.valid?.purged_rows)} validation rows removed)</>, null)}. Whole
              campaign waves stay on one side of each boundary.
            </p>
            <p>
              <strong>Target B</strong> uses the earliest scoring days for training, later ones for validation and the latest for test, with 90-day
              embargo gaps so no label overlaps the next fold.
            </p>
            <p>
              A rolling-origin check retrains Target A at three campaign-wave origins with fixed settings, reporting each wave,
              campaign type and new-versus-habitual buyers. The Target A test fold has been scored more than once after data and protocol
              corrections; no model, feature, threshold or definition was chosen from it (full log in the Target A model card).
            </p>
            {v(() => (
              <FoldTimeline
                days={targetA.label_stats.max_day}
                rows={[
                  {
                    name: "Target A (REAL), exposure days",
                    tone: "a",
                    folds: ([["Train", targetA.split.train], ["Validation", targetA.split.valid], ["Test", targetA.split.test]] as const).map(([name, f]) => ({
                      name,
                      from: f.min_cutoff,
                      to: f.max_cutoff,
                      until: f.outcome_days[1]!,
                    })),
                  },
                  {
                    name: "Target B (SYNTHETIC), scoring days",
                    tone: "b",
                    folds: (["train", "valid", "test"] as const).flatMap((k) => {
                      const d = targetB.folds[k]?.scoring_days ?? [];
                      return d.length ? [{ name: { train: "Train", valid: "Validation", test: "Test" }[k], from: d[0]!, to: d.at(-1)!, until: d.at(-1)! + targetB.labels.horizon_days }] : [];
                    }),
                  },
                ]}
              />
            ), null)}
          </Topic>

          <Topic
            id="premium"
            title="What counts as premium"
            aside={
              <Caveat level="note" title="decision pending (D-23)">
                Which definition becomes official is an owner and mentor decision. Until then the live model uses definition A, and B and C are
                sensitivity analyses on the validation fold only.
              </Caveat>
            }
          >
            <p>
              Private label is not the same as premium. Three definitions are kept apart: <strong>A</strong> private label (the current official
              label, a store-brand proxy); <strong>B</strong> the top unit-price tier of each sub-commodity across all brands; <strong>C</strong>{" "}
              private-label products in the top unit-price tier among private-label products. Unit prices come from parsed pack sizes and from an early reference period only; products that cannot be priced are UNKNOWN, not
              non-premium.
            </p>
          </Topic>

          <Topic
            id="models"
            title="Models, baselines and calibration"
            aside={
              v(() => (
                <Facts
                  items={[
                    ["Base rate, train", fmtPct(targetA.split.train.base_rate)],
                    ["Validation", fmtPct(targetA.split.valid.base_rate)],
                    ["Test", fmtPct(targetA.split.test.base_rate)],
                    ["LightGBM", `${targetA.lightgbm_trees} trees`],
                  ]}
                />
              ), null)
            }
          >
            <p>
              Each target compares a dummy model (the training rate for everyone), a regularised logistic regression and LightGBM. Target B also has a
              rule that ranks by real 90-day spend. LightGBM uses early stopping on the validation fold.
              Probabilities are calibrated with isotonic regression fitted on the validation fold only.
            </p>
            <p>
              Calibration depends on recent data: the base rate drifts down over time {v(() => <>({fmtPct(targetA.split.train.base_rate)} in training, {fmtPct(targetA.split.test.base_rate)} in test), and at the earliest rolling origin the calibration error is 0.0200, a hair above the 0.02 target</>, <>, and with only two earlier campaign waves the calibration error reaches the target limit</>)}. Calibration
              should be refreshed on recent waves before any reuse.
            </p>
          </Topic>

          <Topic id="metrics" title="Metrics" wide>
            {WITHHELD ? (
              <DataTable
                caption="Metric definitions"
                rows={[
                  { m: "PR-AUC ÷ base rate", d: DEFS.prAucRatio },
                  { m: "Top-decile lift", d: DEFS.lift },
                  { m: "ECE", d: DEFS.ece },
                  { m: "Base rate", d: DEFS.baseRate },
                ]}
                rowKey={(r) => r.m}
                columns={[
                  { key: "m", header: "Metric", cell: (r) => r.m },
                  { key: "d", header: "Definition", className: "min-w-[17rem]", cell: (r) => <span className="font-normal text-muted-foreground">{r.d}</span> },
                ]}
              />
            ) : (
            <DataTable
              caption="Metric definitions and the headline values (separate populations: do not compare across targets)"
              rows={[
                { m: "PR-AUC ÷ base rate", d: DEFS.prAucRatio, a: fmtRatio(headlineA().pr_auc_over_base_rate), b: fmtRatio(headlineB().test.pr_auc_over_base_rate) },
                { m: "Top-decile lift", d: DEFS.lift, a: fmtRatio(headlineA().top_decile_lift), b: fmtRatio(headlineB().test.top_decile_lift) },
                { m: "ECE", d: DEFS.ece, a: fmtDecimal(headlineA().ece), b: fmtDecimal(headlineB().test.ece) },
                { m: "Base rate", d: DEFS.baseRate, a: fmtPct(headlineA().base_rate), b: fmtPct(headlineB().test.base_rate) },
              ]}
              rowKey={(r) => r.m}
              columns={[
                { key: "m", header: "Metric", cell: (r) => r.m },
                { key: "d", header: "Definition", className: "min-w-[17rem]", cell: (r) => <span className="font-normal text-muted-foreground">{r.d}</span> },
                { key: "a", header: "Target A (REAL)", align: "right", cell: (r) => r.a },
                { key: "b", header: "Target B (SYNTHETIC)", align: "right", cell: (r) => r.b },
              ]}
            />
            )}
          </Topic>

          <Topic
            id="explanations"
            title="Explanations"
            aside={
              <Facts
                items={[
                  ["Unit", "log-odds, before calibration"],
                  ["Adds up to", "base value + contributions = raw score"],
                  ["Does not show", "percentage points, or causes"],
                ]}
              />
            }
          >
            <p>
              Per-score reasons are TreeSHAP contributions computed by LightGBM on the uncalibrated model, in log-odds: the base value plus all
              contributions equals the raw score. A positive contribution raises the raw score and a negative one lowers it. They are not percentage
              points of the calibrated probability, and they explain the model&apos;s output, not why a customer behaves as they do.
            </p>
          </Topic>

          <Topic id="uplift" title="Propensity is not uplift">
            <p>
              A high propensity often means a household already buys private label. Targeting it may reach purchases that would have happened
              anyway. The campaign planner therefore reports purchases observed among the targeted offers (a historical propensity scenario, not a causal estimate of coupon impact),
              never incremental purchases or margin.
            </p>
            <ExternalStudyNote>
              {v(() => <>{uplift.statement} On X5&apos;s randomised SMS test ({fmtCount(uplift.split.test)} held-out clients), the average effect was{" "}
              {fmtPct(uplift.average_treatment_effect)} (treated {fmtPct(uplift.rates.treated)} against control {fmtPct(uplift.rates.control)}).
              Ranking by an uplift model ({uplift.best_model}) found more of the customers the SMS moved than ranking by propensity did. It
              illustrates the method; it is not evidence about Bazaro campaigns.</>,
              <>A separate retailer (X5 RetailHero) and a separate randomised SMS experiment, never joined to the dunnhumby data. In the
              local build this section reports how an uplift model compared with ranking by propensity. It illustrates the method; it is
              not evidence about Bazaro campaigns.</>)}
            </ExternalStudyNote>
          </Topic>

          <Topic id="transfer" title="Transfer limits">
            <ul className="list-disc space-y-1 pl-5">
              <li>The source is a US grocer with relative day numbers and US dollars, 2,500 households over 711 days. The pipeline transfers to an Indian grocer; the numbers do not.</li>
              <li>The Target A test fold is almost entirely TypeA campaigns{v(() => <> ({fmtPct(targetA.test_campaign_type_share.TypeA ?? null, 1)})</>, null)}; other campaign types are thinly tested.</li>
              <li>Bazaro&apos;s stores and members belong to the fictional brief. Nothing here scores real Bazaro customers.</li>
            </ul>
            <p className="pt-4">
              <ArrowLink href="/app/overview">Open the analytics workspace</ArrowLink>
            </p>
          </Topic>
        </article>
      </div>
    </div>
  );
}
