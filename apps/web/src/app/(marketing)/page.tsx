import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { ArchitectureDiagram } from "@/components/diagrams/architecture";
import { Chapter } from "@/components/landing/chapter";
import { ArrowLink } from "@/components/ui/arrow-link";
import { HeroFallback } from "@/components/landing/hero-fallback";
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

function SectionHead({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="eyebrow text-muted-foreground">{eyebrow}</p>
      <h2 id={id} className="max-w-3xl text-3xl font-semibold sm:text-[2.5rem] sm:leading-[1.08]">{title}</h2>
      {children ? <div className="max-w-2xl text-lg text-muted-foreground">{children}</div> : null}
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
        {/* The scroll story: hero, evidence and five chapters in one column, the instrument beside them (1024 px
            and up) or pinned above them (768 to 1023 px). Sizes live in globals.css (.story). overflow-x-clip lets
            the stage run off the page edge without a sideways scroll and without breaking position: sticky. */}
        <div className="overflow-x-clip">
          <div className="story mx-auto flex max-w-[1280px] flex-col px-4 sm:px-6 lg:grid lg:grid-cols-12 lg:gap-x-10">
            {/* Phones (V-07, owner's choice): below 390 px the headline, eyebrow, gaps and supporting text step down so the
                calls to action reach the first screen of every phone in Playwright's device list (e2e/visual-qa.spec.ts) */}
            <div className="relative z-10 flex flex-col gap-6 pt-8 max-md:gap-4 max-[359px]:pt-4 md:pt-14 lg:col-[1/8] lg:row-[1/2] lg:min-h-[calc((100svh-4rem)*0.5)] lg:justify-end lg:pt-10 [&>*]:animate-[rise_.3s_ease-out_both]">
              {/* `!`: the .eyebrow rule in globals.css comes later in the utilities layer and would otherwise win; one line, not two */}
              <p className="eyebrow text-muted-foreground max-[389px]:tracking-[0.06em]! max-[359px]:text-[0.6875rem]!">Research prototype · retail propensity</p>
              <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.025em] max-[389px]:text-[2.25rem] max-[359px]:text-[1.875rem] sm:text-6xl lg:max-w-[9.4em] lg:text-[length:var(--text-display-xl)]">
                Turn retail signals into sharper campaign decisions.
              </h1>
            </div>
            <div data-hero-copy className="relative z-10 space-y-6 max-md:order-1 max-md:space-y-4 pb-10 pt-6 max-md:pt-0 lg:col-[1/6] lg:row-[2/3] lg:min-h-[calc((100svh-4rem)*0.5-3rem)] [&>*]:animate-[rise_.3s_ease-out_both]">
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
            {/* under reduced motion nothing is pinned: the picture stays with the hero (V-15) */}
            <div className="stage max-md:pb-4 lg:col-[7/13] lg:row-[1/5] lg:motion-reduce:row-[1/3]">
              <div className="stage-pin">
                <HeroVisual />
              </div>
            </div>
            {/* phones: the opened instrument and its words follow the calls to action, which stay on the first screen (V-07) */}
            <figure className="md:hidden max-md:order-2">
              <figcaption className="mb-1 text-sm font-semibold">The same instrument, opened</figcaption>
              <div aria-hidden className="mx-auto aspect-[660/500] w-full max-w-md">
                <HeroFallback open />
              </div>
              <StopList className="mt-3" />
            </figure>

            {/* below 768 px the order classes put the picture between the headline and its supporting text (G-16),
                then the stop list after the calls to action (V-07); nothing in the picture is focusable there, so
                focus order is unchanged */}
            {/* evidence: in the text column, so it never passes over the pinned scene (V-26, A-05) */}
            <section id="evidence" aria-labelledby="evidence-title" className="relative scroll-mt-[var(--chapter-mt)] lg:z-10 border-t border-foreground py-8 max-md:order-3 max-md:mt-10 lg:col-[1/7] lg:row-[3/4] lg:max-w-[34rem]">
              {d ? (
                <>
                  <div className="mb-6 space-y-2">
                    <h2 id="evidence-title" className="text-lg font-semibold">Evaluation evidence — Target A, out-of-time test</h2>
                    <ProvenanceBadge kind="real" detail={`dunnhumby, ${d.period}`} />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-7">
                    {[
                      [fmtRatio(d.a.pr_auc_over_base_rate), "PR-AUC over the base rate", "brief target 4× or more"],
                      [fmtRatio(d.a.top_decile_lift), "lift in the top-scored tenth", "brief target 3× or more"],
                      [fmtDecimal(d.a.ece), "calibration error (ECE)", "brief target 0.02 or less"],
                      [fmtPct(d.top10?.share_of_purchases, 0), "of purchases in the top 10% of scores", `hit rate ${fmtPct(d.top10?.hit_rate, 0)} vs ${fmtPct(d.base)} base`],
                    ].map(([v, l, n]) => (
                      <div key={l} className="flex flex-col border-l-2 border-target-a pl-4">
                        <dt className="order-2 text-sm text-muted-foreground">{l}</dt>
                        <dd className="order-1 font-display text-4xl font-semibold leading-tight tabular sm:text-5xl">{v}</dd>
                        <dd className="order-3 text-xs text-muted-foreground">{n}</dd>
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

            {/* On wide screens the room after the last chapter keeps the instrument and its controls pinned below the
                header while chapter 5 is still being read (V-03). Under reduced motion the chapters take the full
                width, as on phones, and need no such room (V-15). */}
            <div className="chapters relative space-y-24 lg:z-10 py-16 max-md:order-4 lg:col-[1/7] lg:row-[4/5] lg:max-w-[34rem] lg:motion-reduce:col-[1/-1] lg:motion-reduce:max-w-none">
              <Chapter
                index={0}
                id="objectives"
                title="Blanket promotions treat every basket the same."
                lead={
                  <>
                    Propensity models rank households by how likely they are to act, so a limited promotion budget can go where it is most likely to be
                    used. This prototype answers two separate questions, with deliberately different evidence.
                  </>
                }
              >
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-1">
                  <article className="relative space-y-4 rounded-card border bg-surface p-6 transition-shadow duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:shadow-[var(--elevation-2)] border-border-subtle edge-a">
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
                  <article className="relative space-y-4 rounded-card border bg-surface p-6 transition-shadow duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:shadow-[var(--elevation-2)] border-border-subtle edge-b">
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

              <Chapter index={1} id="validate" title="Built so the numbers can be trusted, and their limits seen.">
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

              <Chapter index={2} id="understand" title="From basket to calibrated, explained score.">
                <ol className="border-t border-foreground">
                  {STEPS.map(([t, body]) => (
                    <li key={t} className="grid gap-x-6 gap-y-1 border-b border-border-subtle py-4 sm:grid-cols-[10.5rem_1fr]">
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
                title="Two targets, two scores, kept apart."
                lead={
                  <>
                    Each target has its own model and its own probabilities, calibrated with isotonic regression on the validation fold only. Target A
                    is tested on real dunnhumby data. Target B is learned from a simulation on real households, so its scores carry a SYNTHETIC label
                    wherever they appear. The two scores are never combined.
                  </>
                }
              >
                <div className="grid gap-6 sm:grid-cols-2">
                  {(
                    [
                      ["Target A", "real", "30 days", "Outcome window after a coupon exposure", d ? `${fmtPct(d.base)} of test offers ended in a private-label purchase` : null, "edge-a"],
                      ["Target B", "synthetic", "90 days", "Outcome window after a scoring day", d ? `${fmtPct(d.b.test.base_rate)} of simulated test rows ended in a signup` : null, "edge-b"],
                    ] as const
                  ).map(([t, kind, window, label, rate, edge]) => (
                    <div key={t} className={`space-y-2 pl-4 ${edge}`}>
                      <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold">
                        {t} <ProvenanceBadge kind={kind} />
                      </h3>
                      <p className="font-display text-4xl font-semibold leading-none tabular">{window}</p>
                      <p className="text-sm text-muted-foreground">{label}</p>
                      {rate ? <p className="text-sm text-muted-foreground">{rate}</p> : null}
                    </div>
                  ))}
                </div>
                <ArrowLink href="/methodology#models">How the scores are calibrated</ArrowLink>
              </Chapter>

              <Chapter index={4} id="decide" title="Rank first, then decide how far down to go.">
                <p className="text-lg text-muted-foreground">
                  Put the test offers in order, best score first. A campaign budget decides how far down the list you can go.
                </p>
                <DecideCut reached={d ? planner.curve.map((p) => p.share_of_purchases) : null} />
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
          <SectionHead id="arch-heading" eyebrow="Architecture" title="One Docker Compose stack, one model authority." >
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
