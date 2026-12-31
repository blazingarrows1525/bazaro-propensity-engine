import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { WithheldNotice } from "@/components/provenance/withheld";
import { PRODUCTS } from "@/components/stage/cast";
import { StageSlot } from "@/components/stage/slot";
import { StageProvider } from "@/components/stage/stage-provider";
import { ButtonLink } from "@/components/ui/button";
import { count } from "@/components/charts/scale";
import { eda, planner, WITHHELD } from "@/lib/data";
import { coupons, of100, reached, said } from "@/lib/story";

export const metadata: Metadata = {
  title: { absolute: "Bazaro Propensity Engine — send coupons to the right shoppers" },
};

const WRAP = "mx-auto w-full max-w-[92rem] px-4 sm:px-8";
const STEPS = [
  ["Look", "What did the household buy before?"],
  ["Score", "How likely is the next purchase?"],
  ["Rank", "The best chances come first."],
  ["Contact", "Send coupons only to the top of the list."],
] as const;

/** Three results to remember. A withheld build has none (see lib/deployment.ts). */
function results() {
  const [mail, twenty] = [coupons(eda), reached(planner)[1]!];
  return [
    [of100(twenty.list), `purchases reached with only the best ${twenty.share}% of the offers`],
    ["2 times", `as many personal mailings lead to a used coupon: ${of100(mail.personal)} against ${of100(mail.same)}`],
    [said(eda.totals.sales), `of real sales studied: ${count(eda.totals.households)} households in two years`],
  ] as const;
}

export default function LandingPage() {
  const categories = new Map(WITHHELD ? [] : eda.categories.map((c) => [c.key, c]));
  const stage = { rates: WITHHELD ? null : PRODUCTS.map((p) => categories.get(p.category)?.rate ?? 0), tenths: null, layerNames: [] };
  return (
    <StageProvider data={stage}>
      <section className="aisle on-dark overflow-x-clip text-white [--ground:var(--leaf)]">
        {/* never taller than 58% of its width: beside the headline there is always room for the whole shelf */}
        <div className={`${WRAP} flex flex-col gap-5 pb-8 pt-6 xl:min-h-[min(calc(100svh-4rem),58vw)] xl:justify-center xl:gap-7 xl:py-10`}>
          <h1 data-stage-solid className="display-xl stage-text max-sm:max-w-[13ch] xl:max-w-[42vw] xl:text-[clamp(3.6rem,5vw,6rem)]">
            Send coupons to the right shoppers.
          </h1>
          <StageSlot
            name="haul"
            eager
            // on a narrow screen: what the headline and the buttons leave of the first screen, within the picture's proportions
            className="-mx-4 h-[clamp(max(11rem,30vw),calc(100svh-25rem),74vw)] sm:-mx-8 xl:absolute xl:inset-y-0 xl:left-1/2 xl:right-0 xl:mx-0 xl:h-auto"
            alt="Oak shelves in a grocery shop with twelve own-brand products: milk, cheese, bread, eggs, cream, juice, potatoes, ice cream, soda, frozen peas, cling film and cereal. Illustration."
          />
          {/* on a narrow screen the buttons come first, so they are on the first screen of every phone */}
          <p data-stage-solid className="lead stage-text max-w-[34rem] max-xl:order-last">
            We look at past shopping and find the households that will probably buy our own brand next.
          </p>
          <div data-stage-solid className="stage-text flex flex-wrap gap-4 xl:w-fit">
            <ButtonLink href="/app/overview" size="lg">
              See the results <ArrowRight aria-hidden className="nudge size-5" />
            </ButtonLink>
            <ButtonLink href="/methodology" size="lg" variant="secondary">How it works</ButtonLink>
          </div>
        </div>
      </section>

      <section id="results" aria-labelledby="results-title" data-awning="" className="aisle [--from:var(--leaf)] [--ground:var(--sky)]">
        <div className={`${WRAP} stage-text space-y-9 pb-20 pt-20`}>
          <h2 id="results-title" className="display-lg">What we found</h2>
          {WITHHELD ? (
            <WithheldNotice />
          ) : (
            <dl className="grid gap-5 md:grid-cols-3">
              {results().map(([figure, text]) => (
                <div key={figure} className="flex flex-col-reverse justify-end gap-3 rounded-card bg-surface p-7">
                  <dt className="text-lg leading-snug sm:text-xl">{text}</dt>
                  <dd className="text-[2.5rem] font-extrabold leading-none tracking-[-0.035em] [font-stretch:115%] xl:text-[3.2rem]">{figure}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <section id="steps" aria-labelledby="steps-title" data-awning="" className="aisle [--from:var(--sky)] [--ground:var(--background)]">
        <div className={`${WRAP} stage-text space-y-9 pb-24 pt-20`}>
          <h2 id="steps-title" className="display-lg">How it works</h2>
          <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="flex gap-4">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground text-xl font-extrabold text-white">{i + 1}</span>
                <span className="text-lg"><strong className="block text-2xl font-extrabold">{name}</strong> {text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </StageProvider>
  );
}
