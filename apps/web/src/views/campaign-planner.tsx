/**
 * The full campaign page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld builds next.config.ts
 * aliases this module to views/withheld.tsx, so the chart code it imports never enters the public build (F-11).
 */
import { Columns } from "@/components/charts/columns";
import { count, pct } from "@/components/charts/scale";
import { ReachTowers } from "@/components/charts/reach-towers";
import { Finding } from "@/components/dashboard/finding";
import { PageHeader } from "@/components/dashboard/layout";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { planner } from "@/lib/data";
import { EXAMPLE } from "@/lib/scenario";
import { earned, of100, reached } from "@/lib/story";

export default function PlannerView() {
  const steps = reached(planner);
  const twenty = steps[1]!;
  const plan = earned(planner);
  return (
    <div className="space-y-6">
      <PageHeader title="Plan a campaign" ground="salmon" cast={["soda", "milk", "bread"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="How many offers should we send? Fewer than you think." />

      <Finding id="reach" title={`Send only ${twenty.share}%, still reach ${of100(twenty.list)} purchases`} text={`Our list puts likely buyers first. The same number of offers sent at random reaches only ${of100(twenty.random)}.`} todo={`send to the best ${twenty.share}% of the list. That is ${100 - twenty.share}% fewer offers.`}>
        <ReachTowers steps={steps} />
      </Finding>

      <Finding id="money" title="Example: sending to everyone loses money" text={`Example costs, not Bazaro's: $${EXAMPLE.contact.toFixed(2)} to send, $${EXAMPLE.coupon.toFixed(2)} coupon, $${EXAMPLE.margin} profit, and ${pct(EXAMPLE.added)} of the purchases happen because of the offer. Tested on ${count(planner.totals.offers)} past offers.`} todo={`stop at the best ${plan.best}%, and use your real costs.`}>
        <Columns label="Example profit by length of the list" data={plan.columns} />
      </Finding>

      <p className="px-1 text-muted-foreground">
        These are past purchases. Some shoppers would have bought without a coupon. To know how many a coupon really adds, Bazaro needs a small test: one group gets the coupon, one group does not.
      </p>
    </div>
  );
}
