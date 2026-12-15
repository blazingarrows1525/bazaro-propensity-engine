import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { ArchitectureDiagram } from "@/components/diagrams/architecture";
import { Chapter } from "@/components/landing/chapter";
import { ArrowLink } from "@/components/ui/arrow-link";
import { DecideCut } from "@/components/landing/decide-cut";
import { Reveal } from "@/components/landing/reveal";
import { HeroVisual } from "@/components/landing/hero-visual";
import { ObservatoryProvider } from "@/components/landing/observatory/observatory-context";
import { StopList } from "@/components/landing/observatory/stop-note";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { ButtonLink } from "@/components/ui/button";
import { WithheldNotice } from "@/components/provenance/withheld";
import { headlineA, headlineB, planner, targetA, targetB, WITHHELD } from "@/lib/data";
import { LIVE_DEPLOYMENT } from "@/lib/deployment";
import { fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: "Bazaro Propensity Engine — turn retail signals into sharper campaign decisions" },
};

function SectionHead({ id, n, eyebrow, title, children }: { id?: string; n: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[5rem_1fr]">
      <span aria-hidden className="font-display text-5xl font-semibold text-border-control">{n}</span>
      <div className="space-y-3">
        <p className="eyebrow text-muted-foreground">{eyebrow}</p>
        <h2 id={id} className="max-w-3xl text-3xl font-semibold sm:text-4xl">{title}</h2>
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
  ["Scoring and explanation", LIVE_DEPLOYMENT
      ? "A sealed copy of the FastAPI service's models returns calibrated probabilities with per-score contributions."
      : "A FastAPI service returns calibrated probabilities with per-score contributions."],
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
      <ObservatoryProvider>
        {/* The scroll story (SCROLL_STORYBOARD.md): hero, evidence and five chapters share one grid, so on wide
            screens the scene stays beside the chapters. overflow-x-clip keeps the full-bleed band from adding a
            horizontal scroll without breaking position: sticky. */}
        <div className="overflow-x-clip">
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
            {/* keeps the hero rows at least as tall as the scene and its note, so the evidence band never covers it before a scroll */}
            <div aria-hidden className="hidden lg:col-[1/7] lg:row-[1/3] lg:block lg:min-h-[calc((min(100vw,1280px)-5.5rem)/2*0.8+16rem)]" />
            {/* Phones (V-07, owner's choice): below 390 px the headline, eyebrow, gaps and supporting text step down so the
                calls to action reach the first screen of every phone in Playwright's device list (e2e/visual-qa.spec.ts) */}
            <div className="space-y-6 pt-8 max-md:space-y-4 max-[359px]:pt-4 md:pt-20 lg:col-[1/7] lg:row-[1/2] lg:self-end [&>*]:animate-[rise_.3s_ease-out_both]">
              {/* `!`: the .eyebrow rule in globals.css comes later in the utilities layer and would otherwise win; one line, not two */}
              <p className="eyebrow text-muted-foreground max-[389px]:tracking-[0.06em]! max-[359px]:text-[0.6875rem]!">Research prototype · retail propensity</p>
              <h1 className="text-[2.6rem] font-semibold leading-[1.05] tracking-tight max-[389px]:text-[2.25rem] max-[359px]:text-[1.875rem] sm:text-6xl">
                Turn retail signals into sharper campaign decisions.
              </h1>
            </div>
            <div data-hero-copy className="space-y-6 max-md:order-1 max-md:space-y-4 pb-10 pt-6 max-md:pt-0 lg:col-[1/7] lg:row-[2/3] lg:self-start [&>*]:animate-[rise_.3s_ease-out_both]">
              <p className="max-w-xl text-lg text-muted-foreground max-[359px]:text-base">
                An explainable propensity engine, built as a training prototype: who is likely to trade up to private-label products, tested on
                real grocery data — and a clearly simulated membership journey.
              </p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/app/overview" size="lg">
                  Explore the workspace <ArrowRight aria-hidden className="nudge size-4" />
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
            {/* under reduced motion nothing is pinned: the picture stays with the hero (SCROLL_STORYBOARD, V-15) */}
            <div className="pb-14 max-md:pb-4 lg:col-[7/13] lg:row-[1/5] lg:pt-20 lg:motion-reduce:row-[1/3]">
              <div className="lg:sticky lg:top-[calc(4rem+24px)] lg:motion-reduce:static">
                <HeroVisual />
              </div>
            </div>
            {/* phones: the list of stops follows the calls to action, so they stay on the first screen (V-07) */}
            <div className="md:hidden max-md:order-2">
              <StopList className="mt-0" />
            </div>

            {/* below 768 px the order classes put the picture between the headline and its supporting text (G-16),
                then the stop list after the calls to action (V-07); nothing in the picture is focusable there, so
                focus order is unchanged */}
            {/* evidence strip: a full-bleed band that scrolls over the pinned scene */}
            <section
              id="evidence"
              aria-labelledby="evidence-title"
              className="relative isolate z-20 scroll-mt-20 max-md:order-3 py-10 before:absolute before:inset-y-0 before:-inset-x-[100vmax] before:-z-10 before:border-y before:border-border-subtle before:bg-surface lg:col-[1/-1] lg:row-[3/4]"
            >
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
            </section>

            {/* On wide screens the room after the last chapter is about the pinned scene's height, so the scene and its
                Pause/Reset stay pinned below the header while chapter 5 is still being read (V-03). Under reduced
                motion the chapters take the full width, as on phones, and need no such room (V-15). */}
            <div className="space-y-24 py-20 max-md:order-4 lg:col-[1/7] lg:row-[4/5] lg:pb-[calc((min(100vw,1280px)-5.5rem)/2*0.8+2rem)] lg:motion-reduce:col-[1/-1] lg:motion-reduce:pb-20">
              <Chapter
                index={0}
                id="objectives"
                n="01"
                eyebrow="The problem"
                title="Blanket promotions treat every basket the same."
                lead={
                  <>
                    Propensity models rank households by how likely they are to act, so a limited promotion budget can go where it is most likely to be
                    used. This prototype answers two separate questions, with deliberately different evidence.
                  </>
                }
              >
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-1">
                  <article className="relative space-y-4 rounded-card border bg-surface p-6 transition-shadow duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:shadow-[var(--elevation-2)] border-target-a/40">
                    <ProvenanceBadge kind="real" detail="dunnhumby" />
                    <h3 className="text-2xl font-semibold">
                      {/* the whole card is the link's hit area (G-07, owner-approved) */}
                      <Link href="/app/target-a" className="rounded-control after:absolute after:inset-0 after:rounded-card hover:underline">
                        Target A — premium trade-up
                      </Link>
                    </h3>
                    <p className="text-muted-foreground">{question}</p>
                    {d ? (
                      <p className="text-sm">
                        Test: PR-AUC {fmtRatio(d.a.pr_auc_over_base_rate)} the base rate, top-decile lift {fmtRatio(d.a.top_decile_lift)}, ECE {fmtDecimal(d.a.ece)}.
                      </p>
                    ) : null}
                    <p className="text-xs text-muted-foreground">Outcome: a private-label purchase, used as a proxy for premium; the premium definition is still under review.</p>
                  </article>
                  <article className="relative space-y-4 rounded-card border bg-surface p-6 transition-shadow duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:shadow-[var(--elevation-2)] border-target-b/50">
                    <ProvenanceBadge kind="synthetic" />
                    <h3 className="text-2xl font-semibold">
                      {/* the whole card is the link's hit area (G-07, owner-approved) */}
                      <Link href="/app/target-b" className="rounded-control after:absolute after:inset-0 after:rounded-card hover:underline">
                        Target B — membership signup
                      </Link>
                    </h3>
                    <p className="text-muted-foreground">Will an eligible non-member join a membership programme within 90 days?</p>
                    <SyntheticBanner compact>
                      The programme is simulated on real households. Its scores show the pipeline learns the simulation, not real signup
                      behaviour.
                    </SyntheticBanner>
                  </article>
                </div>
              </Chapter>

              <Chapter index={1} id="validate" n="02" eyebrow="Methodology integrity" title="Built so the numbers can be trusted, and their limits seen.">
                <div className="grid gap-6 sm:grid-cols-2">
                  {[
                    ["Exact label windows", "Target A uses the 30 days [C, C+30); offers without a full window are excluded."],
                    ["Purged validation over time", "A row trains only if its outcome was known before the next fold starts; whole campaign waves stay together."],
                    ["Calibrated on validation only", "Isotonic calibration and early stopping never see the test fold; calibration is re-checked across waves."],
                    ["Synthetic is labelled synthetic", "Target B's simulated labels carry a SYNTHETIC label in every view, chart and score."],
                  ].map(([t, body]) => (
                    <div key={t} className="space-y-2 border-t-2 border-foreground pt-4">
                      <h3 className="text-base font-semibold">{t}</h3>
                      <p className="text-sm text-muted-foreground">{body}</p>
                    </div>
                  ))}
                </div>
                <ArrowLink href="/app/data-quality">See the data-quality checks</ArrowLink>
              </Chapter>

              <Chapter index={2} id="understand" n="03" eyebrow="How it works" title="From basket to calibrated, explained score.">
                <ol className="grid gap-4 sm:grid-cols-2">
                  {STEPS.map(([t, body], i) => (
                    <li key={t} className="relative space-y-2 rounded-card border border-border-subtle bg-surface p-5">
                      <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-foreground font-display text-sm font-semibold text-background">{i + 1}</span>
                      <h3 className="text-base font-semibold">{t}</h3>
                      <p className="text-sm text-muted-foreground">{body}</p>
                    </li>
                  ))}
                </ol>
                <div className="space-y-4">
                  <h3 className="text-2xl font-semibold">Every score shows what moved it.</h3>
                  <p className="text-muted-foreground">
                    Each score comes with its largest TreeSHAP contributions: which features raised or lowered the model&apos;s raw score. They explain
                    the model, not the customer — a strong signal is an association the model learned, never proof of cause.
                  </p>
                  <ArrowLink href="/app/explainability">See the explanations</ArrowLink>
                </div>
              </Chapter>

              <Chapter
                index={3}
                id="estimate"
                n="04"
                eyebrow="Calibrated scores"
                title="Two targets, two scores, kept apart."
                lead={
                  <>
                    Each target has its own model and its own probabilities, calibrated with isotonic regression on the validation fold only. Target A
                    is tested on real dunnhumby data. Target B is learned from a simulation on real households, so its scores carry a SYNTHETIC label
                    wherever they appear. The two scores are never combined.
                  </>
                }
              >
                <div className="flex flex-wrap gap-2">
                  <ProvenanceBadge kind="real" detail="Target A" />
                  <ProvenanceBadge kind="synthetic" detail="Target B" />
                </div>
                <ArrowLink href="/methodology#models">How the scores are calibrated</ArrowLink>
              </Chapter>

              <Chapter index={4} id="decide" n="05" eyebrow="Campaign decisions" title="Rank first, then decide how far down to go.">
                <p className="text-muted-foreground">
                  {d
                    ? <>Targeting the top {d.top10?.share_pct}% of test offers would have reached {fmtPct(d.top10?.share_of_purchases, 0)} of the purchases that happened. </>
                    : <>The planner asks how many of the purchases that actually happened fell among the top-scored offers. </>}
                  The campaign planner lets you move that cut-off.
                </p>
                <DecideCut />
                <Caveat title="propensity is not uplift">
                  Many of those households would have bought private label anyway. Measuring what a coupon adds needs a controlled experiment.
                </Caveat>
                <ArrowLink href="/app/campaign-planner">Open the campaign planner</ArrowLink>
              </Chapter>
            </div>
          </div>
        </div>
      </ObservatoryProvider>

      <div className="mx-auto max-w-[1280px] space-y-24 px-4 pb-20 pt-4 sm:px-6">
        {/* architecture */}
        <section aria-labelledby="arch-heading" className="space-y-8">
          <SectionHead id="arch-heading" n="06" eyebrow="Architecture" title="One Docker Compose stack, one model authority." >
            {LIVE_DEPLOYMENT ? (
              <>
                In the Docker stack, scores and explanations come from the FastAPI service and model files stay inside it. On this public
                site the web server runs a sealed copy of the same two models, held to the FastAPI service&apos;s answers on real rows before
                release.
              </>
            ) : (
              <>The web app never re-implements the model: scores and explanations come from the FastAPI service, and model files stay inside it.</>
            )}
          </SectionHead>
          <Reveal>
            <ArchitectureDiagram />
          </Reveal>
        </section>

        {/* CTA */}
        <Reveal>
        <section className="on-dark rounded-card bg-foreground px-6 py-12 text-background sm:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-semibold text-background">See the evidence for yourself.</h2>
              <p className="text-background/80">
                Model quality, the campaign planner, the synthetic membership study, data quality and a scoring playground.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/app/overview" className="group/link inline-flex min-h-12 items-center gap-2 rounded-control bg-background px-5 font-medium text-foreground transition-[background-color,transform] duration-[var(--motion-fast)] hover:bg-surface-muted active:translate-y-px active:bg-border-subtle motion-reduce:active:translate-y-0">
                Open the workspace <ArrowRight aria-hidden className="nudge size-4" />
              </Link>
              <Link href="/methodology" className="inline-flex min-h-12 items-center rounded-control border border-background/60 px-5 font-medium text-background transition-[background-color,transform] duration-[var(--motion-fast)] hover:bg-background/10 active:translate-y-px active:bg-background/20 motion-reduce:active:translate-y-0">
                Methodology
              </Link>
            </div>
          </div>
        </section>
        </Reveal>
      </div>
    </>
  );
}
