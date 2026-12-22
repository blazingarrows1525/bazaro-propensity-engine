import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fold } from "@/components/dashboard/finding";
import { PageHeader } from "@/components/dashboard/layout";
import { FoldTimeline } from "@/components/diagrams/fold-timeline";
import { Caveat, ExternalStudyNote, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { WithheldNotice } from "@/components/provenance/withheld";
import { HowTabs } from "@/components/shell/how-tabs";
import { DataTable } from "@/components/tables/data-table";
import { ArrowLink } from "@/components/ui/arrow-link";
import { headlineA, headlineB, targetA, targetB, uplift, WITHHELD } from "@/lib/data";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Methodology",
  description: "How the Bazaro propensity prototype defines its targets, splits time, calibrates scores, explains them, and where its evidence stops.",
};

/** One topic: a headline and one or two sentences; the exact rules are behind a click. */
function Topic({ id, title, lead, badge, rules, synthetic = false, children }: { id: string; title: string; lead: ReactNode; badge?: ReactNode; rules?: ReactNode; synthetic?: boolean; children?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="max-sm:scroll-mt-8">
      <div className={cn("panel space-y-5 p-5 sm:p-7", synthetic && "edge-b")}>
        <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
          <h2 id={`${id}-title`} className="min-w-0 grow basis-64 text-balance text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:text-[2.6rem]">{title}</h2>
          {badge}
        </div>
        <div className="max-w-3xl space-y-3 text-pretty sm:text-lg">{lead}</div>
        {children}
        {rules ? (
          <Fold label="The exact rules" always>
            <div className="mt-4 max-w-3xl space-y-4 leading-relaxed">{rules}</div>
          </Fold>
        ) : null}
      </div>
    </section>
  );
}

/** What the model may look at, the day it has to decide, and the days in which the outcome is counted. */
function WindowStrip({ tone, day, days, outcome }: { tone: "a" | "b"; day: string; days: number; outcome: string }) {
  return (
    <div role="img" aria-label={`The model sees only the days before the ${day}. Then ${days} days are watched: ${outcome}`} className="grid leading-tight sm:grid-cols-[minmax(0,1.7fr)_auto_minmax(0,1.2fr)]">
      <span className="flex items-center bg-surface-muted px-5 py-6 font-semibold max-sm:rounded-t-xl sm:rounded-l-xl">Everything before: all the model may see</span>
      <span className="z-[1] grid place-items-center rounded-xl bg-gold px-5 py-3 font-extrabold max-sm:-my-2.5 max-sm:ml-5 max-sm:justify-self-start sm:-mx-2.5 sm:-my-2">{day}</span>
      <span className={cn("flex items-center px-5 py-6 font-bold max-sm:rounded-b-xl sm:rounded-r-xl sm:pl-8", tone === "a" ? "bg-target-a text-white" : "border-2 border-dashed border-target-b bg-target-b-tint text-target-b-deep")}>
        {days} days: {outcome}
      </span>
    </div>
  );
}

const MEASURES = [
  { name: "PR-AUC ÷ base rate", plain: "How much better than guessing it finds the buyers.", exact: DEFS.prAucRatio },
  { name: "Top-decile lift", plain: "How much richer in buyers the top tenth is than the average.", exact: DEFS.lift },
  { name: "ECE", plain: "How far its percentages are from what really happened. Lower is better.", exact: DEFS.ece },
];

export default function MethodologyPage() {
  // In public builds every dunnhumby- or X5-derived value is withheld; v() shows a plain phrase instead.
  const v = (full: () => ReactNode, alt: ReactNode): ReactNode => (WITHHELD ? alt : full());
  return (
    <div className="space-y-10">
      <HowTabs here="/methodology" />
      <PageHeader
        eyebrow="How it works"
        title="How the evidence is built, and where it stops"
        ground="salmon"
        cast={["cheese", "juice", "eggs"]}
        description="Ten short answers. The exact rules are one click below each."
        badges={
          <>
            <ProvenanceBadge kind="real" detail="Target A" />
            <ProvenanceBadge kind="synthetic" detail="Target B" />
            <ProvenanceBadge kind="external" detail="X5 uplift" />
          </>
        }
      />
      {WITHHELD ? <WithheldNotice /> : null}

      <Topic
        id="problem"
        title="Two questions, kept apart"
        lead={<p>A campaign sent to everyone wastes most of its budget. A propensity model puts households in order, by how likely they are to act.</p>}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="edge-a space-y-2 rounded-card bg-surface-sunken p-5">
            <p className="flex flex-wrap items-center gap-2 text-xl font-extrabold">Target A <ProvenanceBadge kind="real" /></p>
            <p>{v(() => targetA.definition.question, "Will a household buy a private-label product in the promoted category within 30 days of coupon exposure?")}</p>
          </div>
          <div className="edge-b space-y-2 rounded-card bg-surface-sunken p-5">
            <p className="flex flex-wrap items-center gap-2 text-xl font-extrabold">Target B <ProvenanceBadge kind="synthetic" /></p>
            <p>Will an eligible non-member join a membership programme within 90 days? The programme is simulated.</p>
          </div>
        </div>
        <p>Their results are reported separately and never combined into one score.</p>
      </Topic>

      <Topic
        id="target-a"
        title="Target A looks back, then waits 30 days"
        badge={<ProvenanceBadge kind="real" />}
        lead={<p>One row is one household, one campaign and one category on offer. The model sees only the days before the offer. Then we wait and see.</p>}
        rules={
          <>
            <p>
              One observation is a <strong>{v(() => targetA.definition.grain, "household × campaign × promoted category")}</strong>, for each category the campaign promotes with private-label
              coupons{v(() => <>: {fmtCount(targetA.label_stats.observations)} observations over {targetA.label_stats.unique_campaigns} campaigns and {targetA.label_stats.unique_commodities} categories, {fmtPct(targetA.label_stats.base_rate)} of them positive</>, null)}. The exposure day is the cutoff <code>C</code>.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Outcome window</strong> <code>[C, C+30)</code>: the exposure day C through day C+29. The label is 1 if the household buys a private-label product in the category in that window.</li>
              <li><strong>Features</strong> use only days before <code>C</code>, over 90-day and 365-day lookbacks and all prior history. A real-data audit changed every row on or after the cutoff and the features did not change.</li>
              <li><strong>Censoring:</strong> {v(() => <>{fmtCount(targetA.label_stats.censored_excluded)} offers</>, "Offers")} whose window would run past the last data day{v(() => <> ({targetA.label_stats.max_day})</>, null)} are excluded, so every label has its full 30 days.</li>
            </ul>
          </>
        }
      >
        <WindowStrip tone="a" day="the offer" days={30} outcome="did it buy the own brand?" />
        <Caveat level="note" title="campaign-level exposure">Exposure is campaign-level: a household in a TypeA campaign may not have received every coupon counted.</Caveat>
      </Topic>

      <Topic
        id="target-b"
        title="Target B waits 90 days, in a simulation"
        synthetic
        badge={<ProvenanceBadge kind="synthetic" />}
        lead={<p>The households and their shopping are real. The programme, its offers and every signup are generated.</p>}
        rules={
          <>
            <p>
              The programme launches on day {v(() => targetB.generator.program.launch_day, "120")}. Every {v(() => targetB.generator.program.scoring_step_days, "28")} days, each
              eligible non-member (at least {v(() => targetB.generator.eligibility.min_baskets, "2")} baskets in the last {v(() => targetB.generator.eligibility.window_days, "90")} days) is
              scored; the label is a signup in <code>[s, s + 90)</code>, with full follow-up required. Members never re-join.{" "}
              {v(() => <>The generator is version {targetB.generator.version}, with the fixed seed {targetB.generator.seed}</>, "The generator has a fixed seed")}; assumptions are in{" "}
              <code>docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md</code>.
            </p>
            <p>
              A model that recovers the generator&apos;s drivers shows the pipeline works. It says nothing about how real customers join a real
              programme: the process is invented, the features overlap with the generator&apos;s inputs by design, and joining does not change the
              (fixed, real) shopping history.
            </p>
          </>
        }
      >
        <WindowStrip tone="b" day="a scoring day" days={90} outcome="did it join?" />
        <SyntheticBanner compact>Membership events, offers, signups, cancellations and labels are generated. Households and their shopping are real.</SyntheticBanner>
      </Topic>

      <Topic
        id="splits"
        title="Learn from the past, test on the future"
        lead={<p>The earliest campaigns train the model, later ones tune it, the latest test it. A row counts only if its outcome was known before the next part began.</p>}
        rules={
          <>
            <p>
              <strong>Target A</strong> is split chronologically by campaign start day{v(() => <> (train up to day {targetA.split.train.max_cutoff}, validation days {targetA.split.valid.min_cutoff}–{targetA.split.valid.max_cutoff}, test days {targetA.split.test.min_cutoff}–{targetA.split.test.max_cutoff})</>, null)}. The split is <strong>purged</strong>: a row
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
          </>
        }
      >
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
        title="Own brand is not the same as premium"
        lead={<p>Today an own-brand purchase stands in for a premium one. Two stricter definitions are tested beside it.</p>}
        rules={
          <p>
            <strong>A</strong> is private label, the current official label and a store-brand proxy; <strong>B</strong> the top unit-price tier of each sub-commodity across all brands; <strong>C</strong>{" "}
            private-label products in the top unit-price tier among private-label products. Unit prices come from parsed pack sizes and from an early reference period only; products that cannot be priced are UNKNOWN, not
            non-premium.
          </p>
        }
      >
        <ul className="grid gap-4 sm:grid-cols-3">
          {[
            ["A", "Any own-brand product", "used by the live model"],
            ["B", "The dearest price tier, any brand", "tested on the validation fold"],
            ["C", "Own brand in its dearest tier", "tested on the validation fold"],
          ].map(([letter, name, use]) => (
            <li key={letter} className="flex items-start gap-3.5 rounded-card bg-surface-sunken p-5">
              <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-xl font-extrabold", letter === "A" ? "bg-target-a text-white" : "bg-target-a-tint")}>{letter}</span>
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-snug">{name}</span>
                <span className="text-muted-foreground">{use}</span>
              </span>
            </li>
          ))}
        </ul>
        <Caveat level="note" title="decision pending (D-23)">
          Which definition becomes official is an owner and mentor decision. Until then the live model uses definition A, and B and C are
          sensitivity analyses on the validation fold only.
        </Caveat>
      </Topic>

      <Topic
        id="models"
        title="A score of 30% should come true 30% of the time"
        lead={<p>LightGBM ranks the offers. A second step, fitted on the validation part only, turns its raw score into an honest percentage.</p>}
        rules={
          <>
            <p>
              Each target compares a dummy model (the training rate for everyone), a regularised logistic regression and LightGBM{v(() => <> (Target A: {targetA.lightgbm_trees} trees)</>, null)}. Target B also has a
              rule that ranks by real 90-day spend. LightGBM uses early stopping on the validation fold.
              Probabilities are calibrated with isotonic regression fitted on the validation fold only.
            </p>
            <p>
              Calibration depends on recent data: the base rate drifts down over time {v(() => <>({fmtPct(targetA.split.train.base_rate)} in training, {fmtPct(targetA.split.valid.base_rate)} in validation, {fmtPct(targetA.split.test.base_rate)} in test), and at the earliest rolling origin the calibration error is 0.0200, a hair above the 0.02 target</>, <>, and with only two earlier campaign waves the calibration error reaches the target limit</>)}. Calibration
              should be refreshed on recent waves before any reuse.
            </p>
          </>
        }
      />

      <Topic
        id="metrics"
        title="Three measures judge it"
        lead={<p>Two for the order, one for the percentages.</p>}
        rules={
          WITHHELD ? (
            <DataTable
              caption="Metric definitions"
              rows={[...MEASURES, { name: "Base rate", exact: DEFS.baseRate }]}
              rowKey={(r) => r.name}
              columns={[
                { key: "m", header: "Metric", cell: (r) => r.name },
                { key: "d", header: "Definition", className: "min-w-[17rem]", cell: (r) => <span className="font-normal text-muted-foreground">{r.exact}</span> },
              ]}
            />
          ) : (
            <DataTable
              caption="Metric definitions and the headline values (separate populations: do not compare across targets)"
              rows={[
                { m: MEASURES[0]!.name, d: DEFS.prAucRatio, a: fmtRatio(headlineA().pr_auc_over_base_rate), b: fmtRatio(headlineB().test.pr_auc_over_base_rate) },
                { m: MEASURES[1]!.name, d: DEFS.lift, a: fmtRatio(headlineA().top_decile_lift), b: fmtRatio(headlineB().test.top_decile_lift) },
                { m: MEASURES[2]!.name, d: DEFS.ece, a: fmtDecimal(headlineA().ece), b: fmtDecimal(headlineB().test.ece) },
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
          )
        }
      >
        <dl className="grid gap-4 sm:grid-cols-3">
          {MEASURES.map((m) => (
            <div key={m.name} className="rounded-card bg-surface-sunken p-5">
              <dt className="text-lg font-bold">{m.name}</dt>
              <dd className="mt-1">{m.plain}</dd>
            </div>
          ))}
        </dl>
      </Topic>

      <Topic
        id="explanations"
        title="Every score can be taken apart"
        lead={<p>Each input pushes the raw score up or down, and the pushes add up to it exactly. They explain the model, not the customer.</p>}
        rules={
          <p>
            Per-score reasons are TreeSHAP contributions computed by LightGBM on the uncalibrated model, in log-odds: the base value plus all
            contributions equals the raw score. A positive contribution raises the raw score and a negative one lowers it. They are not percentage
            points of the calibrated probability, and they explain the model&apos;s output, not why a customer behaves as they do.
          </p>
        }
      >
        <ArrowLink href="/app/explainability">See one taken apart</ArrowLink>
      </Topic>

      <Topic
        id="uplift"
        title="Propensity is not uplift"
        lead={<p>A household with a high score may have bought anyway. What a coupon adds can only be measured with an experiment, and this data has none.</p>}
      >
        <p className="max-w-3xl">
          So the planner reports purchases observed among the targeted offers (a historical propensity scenario, not a causal estimate of coupon impact), never incremental purchases or margin.
        </p>
        <Fold label="What an experiment looks like: another retailer's test" always>
          <div className="mt-4">
            <ExternalStudyNote>
              {v(() => <>{uplift.statement} On X5&apos;s randomised SMS test ({fmtCount(uplift.split.test)} held-out clients), the average effect was{" "}
              {fmtPct(uplift.average_treatment_effect)} (treated {fmtPct(uplift.rates.treated)} against control {fmtPct(uplift.rates.control)}).
              Ranking by an uplift model ({uplift.best_model}) found more of the customers the SMS moved than ranking by propensity did. It
              illustrates the method; it is not evidence about Bazaro campaigns.</>,
              <>A separate retailer (X5 RetailHero) and a separate randomised SMS experiment, never joined to the dunnhumby data. In the
              local build this section reports how an uplift model compared with ranking by propensity. It illustrates the method; it is
              not evidence about Bazaro campaigns.</>)}
            </ExternalStudyNote>
          </div>
        </Fold>
      </Topic>

      <Topic
        id="transfer"
        title="The pipeline carries over. The numbers do not"
        lead={<p>They come from 2,500 households of a US grocer, in dollars, over 711 days. An Indian grocer has to train on its own data.</p>}
        rules={
          <ul className="list-disc space-y-1 pl-5">
            <li>The Target A test fold is almost entirely TypeA campaigns{v(() => <> ({fmtPct(targetA.test_campaign_type_share.TypeA ?? null, 1)})</>, null)}; other campaign types are thinly tested.</li>
            <li>Bazaro&apos;s stores and members belong to the fictional brief. Nothing here scores real Bazaro customers.</li>
          </ul>
        }
      >
        <ArrowLink href="/app/overview">Back to the overview</ArrowLink>
      </Topic>
    </div>
  );
}
