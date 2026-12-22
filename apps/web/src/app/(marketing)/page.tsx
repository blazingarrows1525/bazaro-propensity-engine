import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, ChartScatter } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ArchitectureDiagram } from "@/components/diagrams/architecture";
import { DecideCut } from "@/components/landing/decide-cut";
import { Steps } from "@/components/landing/steps";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { WithheldNotice } from "@/components/provenance/withheld";
import { PRODUCTS } from "@/components/stage/cast";
import { StageSlot } from "@/components/stage/slot";
import { StageProvider } from "@/components/stage/stage-provider";
import { ArrowLink } from "@/components/ui/arrow-link";
import { ButtonLink } from "@/components/ui/button";
import { Slab } from "@/components/ui/tilt";
import { Wobbler } from "@/components/ui/wobbler";
import { eda, headlineA, headlineB, planner, targetA, WITHHELD } from "@/lib/data";
import { LIVE_DEPLOYMENT } from "@/lib/deployment";
import { fmtDecimal, fmtPct, fmtRatio } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: "Bazaro Propensity Engine — turn retail signals into sharper campaign decisions" },
};

const STEPS = [
  ["Retail data", "Real receipts, campaigns and coupons of 2,500 US households over 711 days."],
  ["Validation", "12 clean tables, 23 integrity checks. Nothing is altered silently."],
  ["Point-in-time features", "62 inputs per offer, all from before the day of the offer."],
  ["Calibrated model", "LightGBM, calibrated on one period and tested on a later one."],
  ["Scoring and explanation", LIVE_DEPLOYMENT ? "A sealed copy of the API's models returns a chance, and what moved it." : "A FastAPI service returns a chance, and what moved it."],
] as const;

/** One coloured aisle of the page. `from` is the colour above it, which hangs over its edge as an awning. */
function Aisle({ id, ground, from, labelledBy, className, children }: { id?: string; ground: string; from?: string; labelledBy?: string; className?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-awning={from ? "" : undefined}
      className={`aisle ${className ?? ""}`}
      style={{ "--ground": `var(--${ground})`, "--from": from ? `var(--${from})` : undefined } as CSSProperties}
    >
      {children}
    </section>
  );
}

const WRAP = "mx-auto w-full max-w-[92rem] px-4 sm:px-8";

function Heading({ id, step, title, children, className }: { id: string; step: string; title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`stage-text space-y-5 ${className ?? ""}`}>
      <p className="eyebrow">{step}</p>
      <h2 id={id} className="display-lg">{title}</h2>
      {children ? <div className="lead max-w-2xl">{children}</div> : null}
    </div>
  );
}

export default function LandingPage() {
  // Public builds withhold every dunnhumby-derived number (see lib/deployment.ts).
  const d = WITHHELD
    ? null
    : { a: headlineA(), b: headlineB(), top10: planner.curve[9], base: planner.totals.base_rate,
        period: targetA.meta.evaluation_period.replace("test fold: ", ""), typeA: targetA.test_campaign_type_share.TypeA ?? null };
  const categories = new Map(WITHHELD ? [] : eda.categories.map((c) => [c.key, c]));
  const shelf = PRODUCTS.map((p) => ({ name: p.name, rate: categories.get(p.category)?.rate ?? null }));
  const typical = WITHHELD ? null : [...eda.categories].sort((x, y) => x.rate - y.rate)[Math.floor(eda.categories.length / 2)]!.rate;
  // the share of offers in each tenth of the ranked list that ended in a purchase
  const tenths = d
    ? Array.from({ length: 10 }, (_, i) => {
        const [now, before] = [planner.curve[i * 10 + 9]!, i ? planner.curve[i * 10 - 1]! : { offers: 0, expected_purchases: 0 }];
        return (now.expected_purchases - before.expected_purchases) / (now.offers - before.offers);
      })
    : null;
  const stage = {
    rates: d ? shelf.map((s) => s.rate ?? 0) : null,
    tenths,
    layerNames: STEPS.map(([t]) => t).reverse(), // the carton is counted from the bottom
  };

  return (
    <StageProvider data={stage}>
      {/* ------------------------------------------------------------------ hero */}
      <Aisle ground="leaf" className="on-dark overflow-x-clip text-white">
        {/* never taller than 58% of its width: beside the headline there is always room for the whole shelf */}
        <div className={`${WRAP} flex flex-col gap-5 pb-8 pt-6 xl:min-h-[min(calc(100svh-4rem),58vw)] xl:justify-center xl:gap-7 xl:py-10`}>
          <div className="flex flex-col gap-5 xl:contents">
            <h1 data-stage-solid className="display-xl stage-text max-sm:max-w-[13ch] xl:max-w-[42vw] xl:text-[clamp(3.6rem,5vw,6rem)]">
              Turn retail signals into sharper campaign decisions.
            </h1>
            <StageSlot
              name="haul"
              eager
              // on a narrow screen: what the headline and the buttons leave of the first screen, within the picture's proportions
              className="-mx-4 h-[clamp(max(11rem,30vw),calc(100svh-25rem),74vw)] sm:-mx-8 xl:absolute xl:inset-y-0 xl:left-1/2 xl:right-0 xl:mx-0 xl:h-auto"
              alt="Oak shelves in a grocery shop with twelve own-brand products: milk, cheese, bread, eggs, cream, juice, potatoes, ice cream, soda, frozen peas, cling film and cereal. Illustration."
            />
            {/* the buttons come straight after the headline, so they are on the first screen of every window */}
            <div data-stage-solid className="stage-text flex flex-wrap gap-4 xl:w-fit">
              <ButtonLink href="/app/overview" size="lg">
                Explore the workspace <ArrowRight aria-hidden className="nudge size-5" />
              </ButtonLink>
              <ButtonLink href="/app/data-exploration" size="lg" variant="secondary">
                <ChartScatter aria-hidden className="size-5" /> Explore the data
              </ButtonLink>
            </div>
          </div>
          <div data-stage-solid className="stage-text max-w-[34rem] space-y-4">
            <p className="lead">
              Which households will pick the shop&apos;s own brand next? A model that says who, how sure it is, and why. A training prototype.
            </p>
            <div className="flex flex-wrap gap-2">
              <ProvenanceBadge kind="real" detail="Target A, real retail data" />
              <ProvenanceBadge kind="synthetic" detail="Target B, membership simulation" />
            </div>
            <p className="hidden font-semibold opacity-0 transition-opacity duration-500 group-data-[stage=live]/stage:opacity-100 group-data-[touched]/stage:!opacity-0 xl:block">
              Go on, take something off the shelf and throw it.
            </p>
          </div>
        </div>
      </Aisle>

      {/* ------------------------------------------------------------------ evidence, on shelf wobblers */}
      <Aisle id="evidence" ground="leaf" labelledBy="evidence-title" className="on-dark scroll-mt-16 text-white">
        <div className={`${WRAP} stage-text pb-24 pt-10`}>
          {d ? (
            <>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <h2 id="evidence-title" className="max-w-2xl text-2xl font-bold sm:text-3xl">Evaluation evidence — Target A, out-of-time test</h2>
                <ProvenanceBadge kind="real" detail={`dunnhumby, ${d.period}`} />
              </div>
              <div aria-hidden className="rail -mx-4 sm:-mx-8" />
              <div className="grid grid-cols-1 gap-x-6 gap-y-2 xs:grid-cols-2 xl:grid-cols-4">
                {[
                  [fmtRatio(d.a.pr_auc_over_base_rate), "PR-AUC over the base rate", "brief target 4× or more"],
                  [fmtRatio(d.a.top_decile_lift), "lift in the top-scored tenth", "brief target 3× or more"],
                  [fmtDecimal(d.a.ece), "calibration error (ECE)", "brief target 0.02 or less"],
                  [fmtPct(d.top10?.share_of_purchases, 0), "of purchases in the top 10% of scores", `hit rate ${fmtPct(d.top10?.hit_rate, 0)} vs ${fmtPct(d.base)} base`],
                ].map(([v, l, n]) => (
                  <Wobbler key={l} list sign="flex flex-col px-6 pb-7 pt-6">
                    <dt className="order-2 text-lg font-semibold leading-snug">{l}</dt>
                    <dd className="order-1 mb-2 whitespace-nowrap text-[3.6rem] font-extrabold leading-none tracking-[-0.04em] [font-stretch:125%] xl:text-[clamp(3rem,4.6vw,4.7rem)]">{v}</dd>
                    <dd className="order-3 mt-1 text-muted-foreground">{n}</dd>
                  </Wobbler>
                ))}
              </div>
              <p className="mt-10 max-w-3xl">
                Measured on later campaigns that the model had never seen, {fmtPct(d.typeA, 0)} of them of one type. This is how well it ranks, not
                campaign revenue or incremental sales.
              </p>
            </>
          ) : (
            <>
              <h2 id="evidence-title" className="mb-4 text-2xl font-bold sm:text-3xl">Evaluation evidence</h2>
              <WithheldNotice>
                <p className="text-muted-foreground">
                  In the local build this strip shows the Target A out-of-time test results: ranking (PR-AUC over the base rate,
                  top-decile lift), calibration error and the share of purchases in the top-scored tenth.
                </p>
              </WithheldNotice>
            </>
          )}
        </div>
      </Aisle>

      {/* ------------------------------------------------------------------ 1 observe */}
      <Aisle id="objectives" ground="sky" from="leaf" labelledBy="objectives-title" className="scroll-mt-10">
        <div className={`${WRAP} space-y-16 pb-24 pt-20 lg:pt-28`}>
          <div className="grid items-center gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Heading id="objectives-title" step="Step 1 of 5: observe" title="Blanket promotions treat every basket the same.">
              <p>
                {d ? "Baskets are not the same. After an offer, own-brand milk was bought within 30 days " + fmtPct(shelf[0]!.rate, 0) + " of the time; in a typical category it was " + fmtPct(typical, 0) + ". " : ""}
                A propensity model puts households in order, so a small budget goes where it is most likely to be used.
              </p>
              <ButtonLink href="/app/data-exploration" size="lg" className="mt-7">
                <ChartScatter aria-hidden className="size-5" /> Explore the data
              </ButtonLink>
            </Heading>
            <figure>
              <StageSlot
                name="bars"
                className="aspect-[6/5]"
                alt={d ? "Twelve groceries, each standing on a bar. In the live scene a bar is as tall as its category's own-brand purchase rate; the values follow in a table." : "Twelve groceries standing on bars of equal height. Illustration, no result."}
              />
              {d ? (
                <figcaption className="stage-text mt-3 text-[0.9375rem]">
                  Own-brand purchase rate within 30 days of an offer: the twelve highest of {eda.categories.length} categories, training campaigns. What
                  happened, not what the offer caused.
                  <div className="sr-only">
                    <table>
                    <caption>Own-brand purchase rate within 30 days, by category</caption>
                    <tbody>
                      {shelf.map((s) => (
                        <tr key={s.name}>
                          <th scope="row">{s.name}</th>
                          <td>{fmtPct(s.rate, 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </figcaption>
              ) : null}
            </figure>
          </div>
          <div className="stage-text grid gap-8 lg:grid-cols-2">
            <Slab className="flex flex-col gap-4 p-7 sm:p-9">
              <ProvenanceBadge kind="real" detail="dunnhumby" className="self-start" />
              <h3 className="text-2xl font-extrabold sm:text-3xl">
                {/* the whole card is the link's hit area (G-07) */}
                <Link href="/app/target-a" className="after:absolute after:inset-0 after:rounded-[1.5rem] hover:underline">
                  Target A — premium trade-up
                </Link>
              </h3>
              <p className="lead">Will the household buy the own brand in the promoted category within 30 days of the offer?</p>
              {d ? (
                <p>
                  Test: PR-AUC {fmtRatio(d.a.pr_auc_over_base_rate)} the base rate, top-decile lift {fmtRatio(d.a.top_decile_lift)}, ECE {fmtDecimal(d.a.ece)}.
                </p>
              ) : null}
              <p className="mt-auto text-[0.9375rem] text-muted-foreground">An own-brand purchase stands in for premium. What counts as premium is still under review.</p>
              <span aria-hidden className="absolute inset-y-8 left-0 w-2 rounded-r bg-target-a" />
            </Slab>
            <Slab className="flex flex-col gap-4 p-7 sm:p-9">
              <ProvenanceBadge kind="synthetic" className="self-start" />
              <h3 className="text-2xl font-extrabold sm:text-3xl">
                <Link href="/app/target-b" className="after:absolute after:inset-0 after:rounded-[1.5rem] hover:underline">
                  Target B — membership signup
                </Link>
              </h3>
              <p className="lead">Will an eligible non-member join a membership programme within 90 days?</p>
              <SyntheticBanner compact>
                A simulated programme on real households. It shows the pipeline works, not how real people sign up.
              </SyntheticBanner>
              <span aria-hidden className="absolute inset-y-8 left-0 border-l-8 border-dashed border-target-b" />
            </Slab>
          </div>
        </div>
      </Aisle>

      {/* ------------------------------------------------------------------ 2 validate */}
      <Aisle id="validate" ground="mint" from="sky" labelledBy="validate-title" className="overflow-x-clip">
        <div className={`${WRAP} pt-20 lg:pt-28`}>
          <Heading id="validate-title" step="Step 2 of 5: validate" title="Built so the numbers can be trusted, and their limits seen." className="max-w-5xl" />
        </div>
        <StageSlot name="belt" className="mb-10 mt-8 h-64 w-full sm:h-96" alt="Groceries riding a checkout belt through a scanner that reads each one. Illustration." />
        <div className={`${WRAP} stage-text pb-24`}>
          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["A full 30 days to count", "Offers whose 30 days ran past the end of the data are left out."],
              ["Past trains, future tests", "A row trains only if its outcome was known before the next part began."],
              ["The test stays untouched", "Tuning and calibration never see it."],
              ["Synthetic is labelled synthetic", "Everything simulated says SYNTHETIC, in every view and score."],
            ].map(([t, body]) => (
              <div key={t} className="space-y-2">
                <h3 className="text-xl font-extrabold">{t}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
          <ButtonLink href="/app/data-quality" variant="secondary" size="lg" className="mt-10">See the data checks</ButtonLink>
        </div>
      </Aisle>

      {/* ------------------------------------------------------------------ 3 understand */}
      <Aisle id="understand" ground="salmon" from="mint" labelledBy="understand-title" className="overflow-x-clip">
        <div className={`${WRAP} grid items-center gap-x-12 gap-y-8 pb-24 pt-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] lg:pt-28`}>
          <Heading id="understand-title" step="Step 3 of 5: understand" title="From basket to calibrated, explained score." className="lg:col-start-2 lg:self-end" />
          <StageSlot name="layers" className="aspect-[6/7] lg:col-start-1 lg:row-span-2 lg:row-start-1" alt="A milk carton opened into five layers, one for each step from retail data to a score with its explanation. Illustration." />
          <div className="stage-text space-y-10 lg:col-start-2 lg:self-start">
            <Steps steps={STEPS} />
            <div className="space-y-4">
              <h3 className="text-2xl font-extrabold">Every score shows what moved it.</h3>
              <p className="max-w-2xl">
                What pushed it up, and what pushed it down. That explains the model, not the customer: a strong signal is a pattern, never proof of cause.
              </p>
              <ArrowLink href="/app/explainability">See a score taken apart</ArrowLink>
            </div>
          </div>
        </div>
      </Aisle>

      {/* ------------------------------------------------------------------ 4 estimate */}
      <section id="estimate" aria-labelledby="estimate-title" data-awning="" className="aisle overflow-x-clip [background:linear-gradient(90deg,var(--sky)_50%,var(--rose)_50%)]" style={{ "--from": "var(--salmon)" } as CSSProperties}>
        <div className={`${WRAP} pb-24 pt-20 lg:pt-28`}>
          <Heading id="estimate-title" step="Step 4 of 5: estimate" title="Two targets, two scores, kept apart.">
            <p>
              Target A is tested on real shopping. Target B is learned from a simulation, so it says SYNTHETIC wherever it appears. The two scores are
              never combined.
            </p>
          </Heading>
          <StageSlot name="stands" className="my-10 aspect-[2.2] sm:aspect-[3.3]" alt="Two separate windows: on the left real groceries on oak steps in the shop, for the real data; on the right the same steps as a dashed drawing with hatched, see-through groceries, for the simulation. Illustration." />
          <div className="stage-text grid grid-cols-2 gap-x-6 sm:gap-x-16">
            {(
              [
                ["Target A", "real", "30 days", "Outcome window after a coupon exposure", d ? `${fmtPct(d.base)} of test offers ended in a private-label purchase` : null, "edge-a"],
                ["Target B", "synthetic", "90 days", "Outcome window after a scoring day", d ? `${fmtPct(d.b.test.base_rate)} of simulated test rows ended in a signup` : null, "edge-b"],
              ] as const
            ).map(([t, kind, window, label, rate, edge]) => (
              <div key={t} className={`space-y-2 pl-4 sm:pl-6 ${edge}`}>
                <h3 className="flex flex-wrap items-center gap-2 text-lg font-bold">
                  {t} <ProvenanceBadge kind={kind} />
                </h3>
                <p className="display-lg tabular">{window}</p>
                <p>{label}</p>
                {rate ? <p>{rate}</p> : null}
              </div>
            ))}
          </div>
          <p className="stage-text mt-8">
            <ArrowLink href="/methodology#models">How the scores are calibrated</ArrowLink>
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------------ 5 decide */}
      <section id="decide" aria-labelledby="decide-title" data-awning="" className="aisle overflow-x-clip bg-lilac [--ground:var(--lilac)]" style={{ "--from": "linear-gradient(90deg, var(--sky) 50%, var(--rose) 50%)" } as CSSProperties}>
        <div className={`${WRAP} grid items-center gap-x-10 gap-y-8 pb-24 pt-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] lg:pt-28`}>
          <div className="space-y-7">
            <Heading id="decide-title" step="Step 5 of 5: decide" title="Rank first, then decide how far down to go.">
              <p>Put the test offers in order, best score first. A campaign budget decides how far down the list you can go.</p>
            </Heading>
            <div className="stage-text space-y-6">
              <DecideCut reached={d ? planner.curve.map((p) => p.share_of_purchases) : null} />
              <Caveat title="propensity is not uplift" className="max-w-xl">
                Many of those households would have bought private label anyway. Measuring what a coupon adds needs a controlled experiment.
              </Caveat>
              <ButtonLink href="/app/campaign-planner" size="lg" variant="secondary">Plan a campaign</ButtonLink>
            </div>
          </div>
          <figure>
            <StageSlot name="queue" className="aspect-[5/4]" alt={d ? "Ten bars going down, one for each tenth of the ranked test offers, best scores first. A gold gate stands at the chosen cut-off." : "Ten steps going down, with a gold gate at the chosen cut-off. Illustration, no result."} />
            {d ? (
              <figcaption className="stage-text mt-3 text-[0.9375rem]">
                Each bar is one tenth of the ranked test offers. Its height is the share that ended in an own-brand purchase, from {fmtPct(tenths![0], 0)} in the first
                tenth to {fmtPct(tenths![9])} in the last. The gold gate is your cut-off.
              </figcaption>
            ) : null}
          </figure>
        </div>
      </section>

      {/* ------------------------------------------------------------------ architecture */}
      <Aisle ground="background" from="lilac" labelledBy="arch-heading">
        <div className={`${WRAP} stage-text space-y-10 pb-28 pt-20 lg:pt-28`}>
          <div className="space-y-5">
            <h2 id="arch-heading" className="display-lg max-w-5xl">One Docker Compose stack, one model authority.</h2>
            <div className="lead max-w-3xl">
              {LIVE_DEPLOYMENT ? (
                <>
                  In the Docker stack every score comes from the FastAPI service. On this public site the web server runs a sealed copy of the same
                  two models, checked against that service on real rows before release.
                </>
              ) : (
                <>Every score comes from the FastAPI service, and the model files never leave it.</>
              )}
            </div>
          </div>
          <ArchitectureDiagram />
        </div>
      </Aisle>

      {/* ------------------------------------------------------------------ call to action */}
      <Aisle ground="leaf" from="background" labelledBy="cta-title" className="on-dark overflow-x-clip text-white">
        <StageSlot name="finale" className="h-60 sm:h-80" alt="The same twelve groceries side by side on one shelf of the shop. Illustration." />
        <div className={`${WRAP} pb-24 pt-12 lg:pb-32`}>
          <div className="stage-text flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <h2 id="cta-title" className="display-lg">See the evidence for yourself.</h2>
              <p className="lead">Turn the data around, plan a campaign, ask the model for a score.</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <ButtonLink href="/app/overview" size="lg">
                Open the workspace <ArrowRight aria-hidden className="nudge size-5" />
              </ButtonLink>
              <ButtonLink href="/methodology" size="lg" variant="secondary">
                <BookOpen aria-hidden className="size-5" /> Read the methodology
              </ButtonLink>
            </div>
          </div>
        </div>
      </Aisle>
    </StageProvider>
  );
}
