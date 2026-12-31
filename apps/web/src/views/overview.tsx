/**
 * The full overview, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld builds next.config.ts
 * aliases this module to views/withheld.tsx, so the chart code it imports never enters the public build (F-11).
 */
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Columns } from "@/components/charts/columns";
import { pct } from "@/components/charts/scale";
import { Finding } from "@/components/dashboard/finding";
import { PageHeader } from "@/components/dashboard/layout";
import { ShopNumbers } from "@/components/dashboard/shop-numbers";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { eda, planner } from "@/lib/data";
import { ALL, viewOf } from "@/lib/eda-view";
import { coupons, monthlySales, of100, reached, spenders } from "@/lib/story";

export default function OverviewView() {
  const shop = viewOf(eda, ALL);
  const [money, mail] = [spenders(shop), coupons(eda)];
  const twenty = reached(planner)[1]!;
  const learned = [
    { href: "/app/data-exploration#spenders", figure: pct(money.top), text: "of all sales come from the top 10% of households.", todo: `Keep these ${money.people} happy.`, link: "See the shopping data" },
    { href: "/app/data-exploration#coupons", figure: "2 times", text: `as many personal mailings lead to a used coupon: ${of100(mail.personal)} against ${of100(mail.same)}.`, todo: "Choose coupons from past shopping.", link: "See the coupons" },
    { href: "/app/campaign-planner", figure: of100(twenty.list), text: `purchases are reached with only the best ${twenty.share}% of the offers.`, todo: `Send to the best ${twenty.share}%, not to all.`, link: "See the campaign" },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="The shop on one page" ground="leaf" cast={["milk", "cheese", "bread"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="Two years of real shopping by 2,500 US households." />

      <ShopNumbers view={shop} />

      <Finding id="months" title="December is the best month" text="Sales in each month of the full year, in thousand dollars." todo="have the big campaign ready before December.">
        <Columns label="Sales by month in thousand dollars" data={monthlySales(eda, shop)} />
      </Finding>

      <section aria-labelledby="learned-title" className="space-y-5 pt-4">
        <h2 id="learned-title" className="text-[1.75rem] font-extrabold tracking-[-0.022em] sm:text-4xl">Three things we learned</h2>
        <ul className="grid gap-5 lg:grid-cols-3">
          {learned.map((l) => (
            <li key={l.href} className="panel flex flex-col gap-3 p-6">
              <p className="text-[2.6rem] font-extrabold leading-none tracking-[-0.035em] [font-stretch:115%]">{l.figure}</p>
              <p className="text-lg leading-snug">{l.text}</p>
              <p className="rounded-control bg-target-a-tint px-3.5 py-2.5"><strong>What to do:</strong> {l.todo}</p>
              <Link href={l.href} className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-target-a underline underline-offset-4 hover:decoration-2">
                {l.link} <ArrowRight aria-hidden className="size-4.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
