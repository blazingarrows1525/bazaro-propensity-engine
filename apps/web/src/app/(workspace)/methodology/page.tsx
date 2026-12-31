import type { Metadata } from "next";
import { BrainCircuit, Database, MonitorSmartphone, Package, Server } from "lucide-react";
import { PageHeader } from "@/components/dashboard/layout";
import { WithheldNotice } from "@/components/provenance/withheld";
import { count } from "@/components/charts/scale";
import { dataQuality, eda, features, targetA, WITHHELD } from "@/lib/data";

export const metadata: Metadata = {
  title: "How it works",
  description: "How the Bazaro propensity prototype works: the steps, the test, the technology and its limits.",
};

const H2 = "text-[1.6rem] font-extrabold leading-[1.1] tracking-[-0.022em] sm:text-[2rem]";

export default function MethodologyPage() {
  // a public build has none of the data: the same sentences, without the numbers
  const n = (full: () => string, plain: string) => (WITHHELD ? plain : full());
  const steps = [
    ["Collect", n(() => `Two years of receipts, coupons and campaigns from ${count(eda.totals.households)} households.`, "Receipts, coupons and campaigns of US households.")],
    ["Check", n(() => `${dataQuality.summary.checks_run} checks find mistakes before we use the data.`, "Checks find mistakes before we use the data.")],
    ["Describe", n(() => `${features.target_a.length} facts for each household: how often, how recently, how much.`, "Facts for each household: how often, how recently, how much.")],
    ["Learn", n(() => `The model LightGBM learns the habits. It uses ${targetA.lightgbm_trees} small decision trees.`, "The model LightGBM learns the habits. It uses many small decision trees.")],
    ["Rank", "Every household gets a chance to buy. The best chances come first."],
  ] as const;
  const parts = [
    ["Learn", "The oldest campaigns", n(() => `${count(targetA.split.train.n)} offers`, ""), "bg-target-a text-white"],
    ["Tune", "The next ones", n(() => `${count(targetA.split.valid.n)} offers`, ""), "bg-target-a-tint"],
    ["Test", "The newest campaigns", n(() => `${count(targetA.split.test.n)} offers`, ""), "bg-gold"],
  ] as const;
  const stack = [
    [Database, "Data", "Python, pandas, SQLite", "Cleans the receipts and builds the tables."],
    [BrainCircuit, "Model", "LightGBM, scikit-learn, SHAP", "Gives the chance to buy, and the reasons."],
    [Server, "Service", "FastAPI", "Answers when somebody asks for a score."],
    [MonitorSmartphone, "Screens", "Next.js, Power BI", "What marketing sees and clicks."],
    [Package, "Delivery", "Docker, GitHub Actions, Vercel", "Runs the same everywhere, and tests every change."],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader title="How it works" ground="lilac" cast={["cheese", "juice", "eggs"]} description="From receipts to a list of likely buyers, in five steps." />
      {WITHHELD ? <WithheldNotice /> : null}

      <section id="steps" aria-labelledby="steps-title" className="panel space-y-6 p-5 sm:p-7">
        <h2 id="steps-title" className={H2}>Five steps</h2>
        <ol className="grid gap-x-6 gap-y-7 sm:grid-cols-2 xl:grid-cols-5">
          {steps.map(([name, text], i) => (
            <li key={name} className="flex gap-4 xl:flex-col xl:gap-3">
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-lg font-extrabold text-white">{i + 1}</span>
              <span><strong className="block text-xl font-extrabold">{name}</strong> {text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="test" aria-labelledby="test-title" className="panel space-y-6 p-5 sm:p-7">
        <div className="space-y-2">
          <h2 id="test-title" className={H2}>A fair test: learn from the past, test on the future</h2>
          <p className="max-w-3xl text-muted-foreground sm:text-lg">The model never sees the test campaigns while it learns. So the results show how it works on new campaigns.</p>
        </div>
        <ol className="grid gap-1.5 sm:grid-cols-3">
          {parts.map(([name, what, size, look]) => (
            <li key={name} className={`px-5 py-5 first:rounded-t-xl last:rounded-b-xl sm:first:rounded-l-xl sm:first:rounded-tr-none sm:last:rounded-r-xl sm:last:rounded-bl-none ${look}`}>
              <strong className="block text-xl font-extrabold">{name}</strong> {what}
              {size ? <span className="mt-1 block font-bold">{size}</span> : null}
            </li>
          ))}
        </ol>
      </section>

      <section id="stack" aria-labelledby="stack-title" className="panel space-y-5 p-5 sm:p-7">
        <h2 id="stack-title" className={H2}>The technology, and why we need it</h2>
        <dl className="divide-y divide-border-subtle">
          {stack.map(([Icon, layer, tools, why]) => (
            <div key={layer} className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[9rem_minmax(0,17rem)_minmax(0,1fr)] sm:items-center">
              <dt className="flex items-center gap-2.5 text-lg font-extrabold"><Icon aria-hidden className="size-5 shrink-0" /> {layer}</dt>
              <dd className="font-semibold">{tools}</dd>
              <dd>{why}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="limits" aria-labelledby="limits-title" className="panel space-y-4 p-5 sm:p-7">
        <h2 id="limits-title" className={H2}>Good to know</h2>
        <ul className="max-w-3xl list-disc space-y-2 pl-5 sm:text-lg">
          <li>The data is from a US shop (dunnhumby, The Complete Journey). Bazaro has to train the model again on its own data.</li>
          <li>The model says who will probably buy. It does not say who buys <em>because of</em> the coupon.</li>
          <li>The membership test is SYNTHETIC: the sign-ups are simulated.</li>
          <li>This is a training project, not a system in use.</li>
        </ul>
      </section>
    </div>
  );
}
