/**
 * The full shopping data page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld builds
 * next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never enters the public
 * build (F-11).
 */
import { Bars3D } from "@/components/charts/bars-3d";
import { Columns } from "@/components/charts/columns";
import { pct } from "@/components/charts/scale";
import { Finding } from "@/components/dashboard/finding";
import { PageHeader } from "@/components/dashboard/layout";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { eda } from "@/lib/data";
import { coupons, departments, habit, spenders } from "@/lib/story";

export default function DataExplorationView() {
  const [shelf, money, mail, again] = [departments(eda), spenders(eda), coupons(eda), habit(eda)];
  return (
    <div className="space-y-6">
      <PageHeader title="Shopping data" ground="mint" cast={["eggs", "potatoes", "soda"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="What shoppers buy, who brings the money, and which coupons work." />

      <Finding id="habit" title="Shoppers who bought last week buy again most often" text="How many bought our own brand within 30 days of an offer? It depends on when they last bought it." todo="send the offer soon after a purchase. After a month the chance is much lower.">
        <Bars3D ground="mint" label="Share that bought the own brand within 30 days of an offer, by last purchase" data={again} />
      </Finding>

      <div className="grid gap-6 xl:grid-cols-2">
        <Finding id="departments" title={`Groceries bring ${pct(shelf.share)} of all sales`} text="The five biggest departments, without fuel. Under each: how much of it is our own brand." todo={`grow our own brand in Home & health. It is only ${pct(shelf.second.own_brand_share)} there.`}>
          <Columns label="Sales by department" data={shelf.columns} />
        </Finding>
        <Finding id="spenders" title={`The top 10% of shoppers bring ${pct(money.top)} of sales`} text="Households sorted by how much they spend." todo={`keep these ${money.people} households happy.`}>
          <Columns label="Share of sales" data={money.columns} />
        </Finding>
        <Finding id="coupons" className="xl:col-span-2" title="Personal coupons are used twice as often" text={`Out of 100 campaign mailings, how many led to a used coupon: ${Math.round(mail.personal * 100)} against ${Math.round(mail.same * 100)}.`} todo="base coupons on what each shopper buys.">
          <div className="mx-auto max-w-2xl"><Columns label="Mailings with a coupon used" data={mail.columns} /></div>
        </Finding>
      </div>
    </div>
  );
}
