import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Caveat, ExternalStudyNote, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { DataTable } from "@/components/tables/data-table";
import { headlineA, headlineB, planner, targetA, targetB, uplift } from "@/lib/data";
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

function H2({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 border-t border-border-subtle pt-10 text-2xl font-semibold">
      {children}
    </h2>
  );
}

export default function MethodologyPage() {
  const a = headlineA();
  const b = headlineB();
  const t = targetA.split;
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <header className="max-w-3xl space-y-4 pb-8">
        <p className="eyebrow text-muted-foreground">Methodology</p>
        <h1 className="text-4xl font-semibold sm:text-5xl">How the evidence is built, and where it stops</h1>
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

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow mb-2 text-muted-foreground">On this page</p>
          <ol className="space-y-1 text-sm">
            {TOC.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex min-h-8 items-center hover:underline">{label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="prose-measure min-w-0 max-w-3xl space-y-5 leading-relaxed">
          <H2 id="problem">Business problem and the two targets</H2>
          <p>
            Blanket promotions treat every household the same. A propensity model ranks households by how likely they are to do
            something, so a limited budget can go where it is most likely to be used. The project has two separate objectives:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Target A (REAL):</strong> {targetA.definition.question}</li>
            <li><strong>Target B (SYNTHETIC):</strong> will an eligible non-member join a membership programme within 90 days? The programme is simulated.</li>
          </ul>
          <p>Their results are reported separately and never combined into one score.</p>

          <H2 id="target-a">Target A: labels, windows and features</H2>
          <p>
            One observation is a <strong>{targetA.definition.grain}</strong>: a household exposed to a coupon campaign, for each category
            the campaign promotes with private-label coupons ({fmtCount(targetA.label_stats.observations)} observations). The exposure day is
            the cutoff <code>C</code>.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Outcome window</strong> <code>{targetA.definition.window}</code>: {targetA.definition.window_note}. The label is 1 if the household buys a private-label product in the category in that window.</li>
            <li><strong>Features</strong> use only days before <code>C</code>, over 90-day and 365-day lookbacks and all prior history. A real-data audit changed every row on or after the cutoff and the features did not change.</li>
            <li><strong>Censoring:</strong> {fmtCount(targetA.label_stats.censored_excluded)} offers whose window would run past the last data day ({targetA.label_stats.max_day}) are excluded, so every label has its full 30 days.</li>
          </ul>
          <Caveat title="campaign-level exposure">{targetA.definition.exposure_note}</Caveat>

          <H2 id="target-b">Target B: the synthetic membership programme</H2>
          <SyntheticBanner compact>Membership events, offers, signups, cancellations and labels are generated. Households and their shopping are real.</SyntheticBanner>
          <p>
            The programme launches on day {targetB.generator.program.launch_day}. Every {targetB.generator.program.scoring_step_days} days, each
            eligible non-member (at least {targetB.generator.eligibility.min_baskets} baskets in the last {targetB.generator.eligibility.window_days} days) is
            scored; the label is a signup in <code>[s, s + {targetB.labels.horizon_days})</code>, with full follow-up required. Members never
            re-join. Generator v{targetB.generator.version}, seed {targetB.generator.seed}; assumptions are in{" "}
            <code>docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md</code>.
          </p>
          <p>
            A model that recovers the generator&apos;s drivers shows the pipeline works. It says nothing about how real customers join a real
            programme: the process is invented, the features overlap with the generator&apos;s inputs by design, and joining does not change the
            (fixed, real) shopping history.
          </p>

          <H2 id="splits">Time, censoring and validation</H2>
          <p>
            <strong>Target A</strong> is split chronologically by campaign start day: train up to day {t.train.max_cutoff}, validation days{" "}
            {t.valid.min_cutoff}–{t.valid.max_cutoff}, test days {t.test.min_cutoff}–{t.test.max_cutoff}. The split is <strong>purged</strong>: a row
            trains or calibrates only if its 30-day outcome window has closed before the next fold&apos;s first scoring day
            ({fmtCount(targetA.purge.train?.purged_rows)} training and {fmtCount(targetA.purge.valid?.purged_rows)} validation rows removed). Whole
            campaign waves stay on one side of each boundary.
          </p>
          <p>
            <strong>Target B</strong> uses scoring days {targetB.folds.train?.scoring_days[0]}–{targetB.folds.train?.scoring_days.at(-1)} for training,{" "}
            {targetB.folds.valid?.scoring_days.join(" and ")} for validation and {targetB.folds.test?.scoring_days.join(" and ")} for test, with 90-day
            embargo gaps so no label overlaps the next fold.
          </p>
          <p>
            A rolling-origin check retrains Target A at days {targetA.rolling_protocol.origins.join(", ")} with fixed settings, reporting each wave,
            campaign type and new-versus-habitual buyers. The Target A test fold has been scored more than once after data and protocol
            corrections; no model, feature, threshold or definition was chosen from it (full log in the Target A model card).
          </p>

          <H2 id="premium">What counts as premium</H2>
          <p>
            Private label is not the same as premium. Three definitions are kept apart: <strong>A</strong> private label (the current official
            label, a store-brand proxy); <strong>B</strong> the top unit-price tier of each sub-commodity across all brands; <strong>C</strong>{" "}
            private-label products in the top unit-price tier among private-label products. Unit prices come from parsed pack sizes and from days{" "}
            {targetA.premium.price_reference_days[0]}–{targetA.premium.price_reference_days[1]} only; products that cannot be priced are UNKNOWN, not
            non-premium.
          </p>
          <Caveat title="decision pending (D-23)">
            Which definition becomes official is an owner and mentor decision. Until then the live model uses definition A, and B and C are
            sensitivity analyses on the validation fold only.
          </Caveat>

          <H2 id="models">Models, baselines and calibration</H2>
          <p>
            Each target compares a dummy model (the training rate for everyone), a regularised logistic regression and LightGBM. Target B also has a
            rule that ranks by real 90-day spend. LightGBM uses early stopping on the validation fold ({targetA.lightgbm_trees} trees for Target A).
            Probabilities are calibrated with isotonic regression fitted on the validation fold only.
          </p>
          <p>
            Calibration depends on recent data: the base rate drifts down over time ({fmtPct(t.train.base_rate)} in training,{" "}
            {fmtPct(t.test.base_rate)} in test), and at the earliest rolling origin the calibration error is 0.0200, a hair above the 0.02 target. Calibration
            should be refreshed on recent waves before any reuse.
          </p>

          <H2 id="metrics">Metrics</H2>
          <DataTable
            caption="Metric definitions and the headline values (separate populations: do not compare across targets)"
            rows={[
              { m: "PR-AUC ÷ base rate", d: DEFS.prAucRatio, a: fmtRatio(a.pr_auc_over_base_rate), b: fmtRatio(b.test.pr_auc_over_base_rate) },
              { m: "Top-decile lift", d: DEFS.lift, a: fmtRatio(a.top_decile_lift), b: fmtRatio(b.test.top_decile_lift) },
              { m: "ECE", d: DEFS.ece, a: fmtDecimal(a.ece), b: fmtDecimal(b.test.ece) },
              { m: "Base rate", d: DEFS.baseRate, a: fmtPct(a.base_rate), b: fmtPct(b.test.base_rate) },
            ]}
            rowKey={(r) => r.m}
            columns={[
              { key: "m", header: "Metric", cell: (r) => r.m },
              { key: "d", header: "Definition", cell: (r) => <span className="font-normal text-muted-foreground">{r.d}</span> },
              { key: "a", header: "Target A (REAL)", align: "right", cell: (r) => r.a },
              { key: "b", header: "Target B (SYNTHETIC)", align: "right", cell: (r) => r.b },
            ]}
          />

          <H2 id="explanations">Explanations</H2>
          <p>
            Per-score reasons are TreeSHAP contributions computed by LightGBM on the uncalibrated model, in log-odds: the base value plus all
            contributions equals the raw score. A positive contribution raises the raw score and a negative one lowers it. They are not percentage
            points of the calibrated probability, and they explain the model&apos;s output, not why a customer behaves as they do.
          </p>

          <H2 id="uplift">Propensity is not uplift</H2>
          <p>
            A high propensity often means a household already buys private label. Targeting it may reach purchases that would have happened
            anyway. The campaign planner therefore reports purchases observed among the targeted offers ({planner.caveat.toLowerCase()}),
            never incremental purchases or margin.
          </p>
          <ExternalStudyNote>
            {uplift.statement} On X5&apos;s randomised SMS test ({fmtCount(uplift.split.test)} held-out clients), the average effect was{" "}
            {fmtPct(uplift.average_treatment_effect)} (treated {fmtPct(uplift.rates.treated)} against control {fmtPct(uplift.rates.control)}).
            Ranking by an uplift model ({uplift.best_model}) found more of the customers the SMS moved than ranking by propensity did. It
            illustrates the method; it is not evidence about Bazaro campaigns.
          </ExternalStudyNote>

          <H2 id="transfer">Transfer limits</H2>
          <ul className="list-disc space-y-1 pl-5">
            <li>The source is a US grocer with relative day numbers and US dollars, 2,500 households over 711 days. The pipeline transfers to an Indian grocer; the numbers do not.</li>
            <li>{fmtPct(targetA.test_campaign_type_share.TypeA ?? null, 1)} of the Target A test fold is TypeA; other campaign types are thinly tested.</li>
            <li>Bazaro&apos;s stores and members belong to the fictional brief. Nothing here scores real Bazaro customers.</li>
          </ul>
          <p className="pt-4">
            <Link href="/app/overview" className="font-medium text-target-a underline">Open the analytics workspace</Link>
          </p>
        </article>
      </div>
    </div>
  );
}
