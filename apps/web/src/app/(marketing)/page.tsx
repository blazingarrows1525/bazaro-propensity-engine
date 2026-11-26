import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { ArchitectureDiagram } from "@/components/diagrams/architecture";
import { HeroVisual } from "@/components/landing/hero-visual";
import { ObservatoryProvider } from "@/components/landing/observatory/observatory-context";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { ButtonLink } from "@/components/ui/button";
import { WithheldNotice } from "@/components/provenance/withheld";
import { headlineA, headlineB, planner, targetA, targetB, WITHHELD } from "@/lib/data";
import { fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: "Bazaro Propensity Engine — turn retail signals into sharper campaign decisions" },
};

function SectionHead({ n, eyebrow, title, children }: { n: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[5rem_1fr]">
      <span aria-hidden className="font-display text-5xl font-semibold text-border-control">{n}</span>
      <div className="space-y-3">
        <p className="eyebrow text-muted-foreground">{eyebrow}</p>
        <h2 className="max-w-3xl text-3xl font-semibold sm:text-4xl">{title}</h2>
        {children ? <div className="max-w-2xl text-lg text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  );
}

const STEPS = [
  ["Retail data", "Real dunnhumby transactions, products, campaigns and coupons for 2,500 US households over 711 days."],
  ["Validation", "A canonical layer of 12 tables with 23 integrity checks; nothing is altered silently."],
  ["Point-in-time features", "62 features per offer, using only days before the exposure day; audited for leakage."],
  ["Calibrated model", "LightGBM with isotonic calibration, chosen and calibrated on a validation fold, tested out of time."],
  ["Scoring and explanation", "A FastAPI service returns calibrated probabilities with per-score contributions."],
] as const;

export default function LandingPage() {
  // Public builds withhold every dunnhumby-derived number (see lib/deployment.ts).
  const d = WITHHELD
    ? null
    : { a: headlineA(), b: headlineB(), top10: planner.curve[9], base: planner.totals.base_rate,
        period: targetA.meta.evaluation_period.replace("test fold: ", ""), typeA: targetA.test_campaign_type_share.TypeA ?? null,
        question: targetA.definition.question, proxy: targetA.definition.outcome_proxy, gen: targetB.generator.version };
  const question = "Will the household buy a private-label product in the promoted category within 30 days of coupon exposure?";
  return (
    <>
      {/* hero */}
      <section className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 pb-16 pt-12 sm:px-6 md:pt-20 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6 [&>*]:animate-[rise_.3s_ease-out_both]">
          <p className="eyebrow text-muted-foreground">Research prototype · retail propensity</p>
          <h1 className="text-[2.6rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Turn retail signals into sharper campaign decisions.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            An explainable propensity engine, built as a training prototype: who is likely to trade up to private-label products, tested on
            real grocery data — and a clearly simulated membership journey.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/app/overview" size="lg">
              Explore the workspace <ArrowRight aria-hidden className="size-4" />
            </ButtonLink>
            <ButtonLink href="/methodology" size="lg" variant="secondary">
              <BookOpen aria-hidden className="size-4" /> Read the methodology
            </ButtonLink>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <ProvenanceBadge kind="real" detail="Target A · real retail data" />
            <ProvenanceBadge kind="synthetic" detail="Target B · membership simulation" />
          </div>
        </div>
        <div className="lg:col-span-6">
          <ObservatoryProvider>
            <HeroVisual />
          </ObservatoryProvider>
        </div>
      </section>

      {/* evidence strip */}
      <section id="evidence" aria-labelledby="evidence-title" className="scroll-mt-20 border-y border-border-subtle bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
          {d ? (
          <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 id="evidence-title" className="text-lg font-semibold">Evaluation evidence — Target A, out-of-time test</h2>
            <ProvenanceBadge kind="real" detail={`dunnhumby, ${d.period}`} />
          </div>
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [fmtRatio(d.a.pr_auc_over_base_rate), "PR-AUC over the base rate", "brief target 4× or more"],
              [fmtRatio(d.a.top_decile_lift), "lift in the top-scored tenth", "brief target 3× or more"],
              [fmtDecimal(d.a.ece), "calibration error (ECE)", "brief target 0.02 or less"],
              [fmtPct(d.top10?.share_of_purchases, 0), "of purchases in the top 10% of scores", `hit rate ${fmtPct(d.top10?.hit_rate, 0)} vs ${fmtPct(d.base)} base`],
            ].map(([v, l, n]) => (
              <div key={l} className="border-l-2 border-target-a pl-4">
                <dt className="text-sm text-muted-foreground">{l}</dt>
                <dd className="font-display text-4xl font-semibold tabular">{v}</dd>
                <dd className="text-xs text-muted-foreground">{n}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-3xl text-xs text-muted-foreground">
            Calibrated LightGBM on the held-out test fold of a US grocer&apos;s data. {fmtPct(d.typeA, 0)} of that
            fold is one campaign type. These are ranking and calibration results, not campaign revenue or incremental sales.
          </p>
        
          </>
          ) : (
            <>
              <h2 id="evidence-title" className="mb-4 text-lg font-semibold">Evaluation evidence</h2>
              <WithheldNotice>
                <p className="text-muted-foreground">
                  In the local build this strip shows the Target A out-of-time test results: ranking (PR-AUC over the base rate,
                  top-decile lift), calibration error and the share of purchases in the top-scored tenth.
                </p>
              </WithheldNotice>
            </>
          )}
          </div>
      </section>

      <div className="mx-auto max-w-[1280px] space-y-24 px-4 py-20 sm:px-6">
        {/* problem + objectives */}
        <section id="objectives" aria-labelledby="objectives-title" className="scroll-mt-20 space-y-10">
          <SectionHead n="01" eyebrow="The problem" title="Blanket promotions treat every basket the same.">
            Propensity models rank households by how likely they are to act, so a limited promotion budget can go where it is most likely to be
            used. This prototype answers two separate questions, with deliberately different evidence.
          </SectionHead>
          <h2 id="objectives-title" className="sr-only">Two prediction objectives</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="space-y-4 rounded-card border border-target-a/40 bg-surface p-6">
              <ProvenanceBadge kind="real" detail="dunnhumby" />
              <h3 className="text-2xl font-semibold">Target A — premium trade-up</h3>
              <p className="text-muted-foreground">{question}</p>
              {d ? (
                <p className="text-sm">
                  Test: PR-AUC {fmtRatio(d.a.pr_auc_over_base_rate)} the base rate, top-decile lift {fmtRatio(d.a.top_decile_lift)}, ECE {fmtDecimal(d.a.ece)}.
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">Outcome: a private-label purchase, used as a proxy for premium; the premium definition is still under review.</p>
            </article>
            <article className="space-y-4 rounded-card border border-target-b/50 bg-surface p-6">
              <ProvenanceBadge kind="synthetic" />
              <h3 className="text-2xl font-semibold">Target B — membership signup</h3>
              <p className="text-muted-foreground">Will an eligible non-member join a membership programme within 90 days?</p>
              <SyntheticBanner compact>
                The programme is simulated on real households. Its scores show the pipeline learns the simulation, not real signup
                behaviour.
              </SyntheticBanner>
            </article>
          </div>
        </section>

        {/* how it works */}
        <section aria-labelledby="how-title" className="space-y-10">
          <SectionHead n="02" eyebrow="How it works" title="From basket to calibrated, explained score." />
          <h2 id="how-title" className="sr-only">How it works</h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="relative space-y-2 rounded-card border border-border-subtle bg-surface p-5">
                <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-foreground font-display text-sm font-semibold text-background">{i + 1}</span>
                <h3 className="text-base font-semibold">{t}</h3>
                <p className="text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* interpretability + decisions */}
        <section className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <div className="space-y-5">
            <SectionHead n="03" eyebrow="Interpretability" title="Every score shows what moved it." />
            <p className="text-muted-foreground">
              Each score comes with its largest TreeSHAP contributions: which features raised or lowered the model&apos;s raw score. They explain
              the model, not the customer — a strong signal is an association the model learned, never proof of cause.
            </p>
            <Link href="/app/explainability" className="inline-flex min-h-10 items-center gap-1.5 font-medium text-target-a hover:underline">
              See the explanations <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <div className="space-y-5">
            <SectionHead n="04" eyebrow="Campaign decisions" title="Rank first, then decide how far down to go." />
            <p className="text-muted-foreground">
              {d
                ? <>Targeting the top {d.top10?.share_pct}% of test offers would have reached {fmtPct(d.top10?.share_of_purchases, 0)} of the purchases that happened. </>
                : <>The planner asks how many of the purchases that actually happened fell among the top-scored offers. </>}
              The campaign planner lets you move that cut-off.
            </p>
            <Caveat title="propensity is not uplift">
              Many of those households would have bought private label anyway. Measuring what a coupon adds needs a controlled experiment.
            </Caveat>
          </div>
        </section>

        {/* integrity */}
        <section aria-labelledby="integrity-title" className="space-y-10">
          <SectionHead n="05" eyebrow="Methodology integrity" title="Built so the numbers can be trusted, and their limits seen." />
          <h2 id="integrity-title" className="sr-only">Methodology integrity</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Exact label windows", "Target A uses the 30 days [C, C+30); offers without a full window are excluded."],
              ["Purged validation over time", "A row trains only if its outcome was known before the next fold starts; whole campaign waves stay together."],
              ["Calibrated on validation only", "Isotonic calibration and early stopping never see the test fold; calibration is re-checked across waves."],
              ["Synthetic is labelled synthetic", "Target B's simulated labels carry a SYNTHETIC label in every view, chart and score."],
            ].map(([t, d]) => (
              <div key={t} className="space-y-2 border-t-2 border-foreground pt-4">
                <h3 className="text-base font-semibold">{t}</h3>
                <p className="text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* architecture */}
        <section aria-labelledby="arch-heading" className="space-y-8">
          <SectionHead n="06" eyebrow="Architecture" title="One Docker Compose stack, one model authority." >
            The web app never re-implements the model: scores and explanations come from the FastAPI service, and model files stay inside it.
          </SectionHead>
          <h2 id="arch-heading" className="sr-only">Architecture</h2>
          <ArchitectureDiagram />
        </section>

        {/* CTA */}
        <section className="on-dark rounded-card bg-foreground px-6 py-12 text-background sm:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-semibold text-background">See the evidence for yourself.</h2>
              <p className="text-background/80">
                Model quality, the campaign planner, the synthetic membership study, data quality and a scoring playground.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/app/overview" className="inline-flex min-h-12 items-center gap-2 rounded-control bg-background px-5 font-medium text-foreground hover:bg-surface-muted">
                Open the workspace <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/methodology" className="inline-flex min-h-12 items-center rounded-control border border-background/60 px-5 font-medium text-background hover:bg-background/10">
                Methodology
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
