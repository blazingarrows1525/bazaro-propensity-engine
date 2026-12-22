/**
 * The interactive EDA, rendered only when BAZARO_DATA_PUBLICATION is "full"; withheld builds alias this module
 * and its data to stubs (next.config.ts). Every number comes from eda.json: aggregates over many households that
 * src/bazaro/eda_cube.py computes from the raw tables (tests/analysis/test_eda_cube.py holds them to the
 * published findings in docs/analysis/EDA_FINDINGS.md).
 */
import { PageHeader, Period, Section } from "@/components/dashboard/layout";
import { CalendarGrid, MonthStart } from "@/components/eda/calendar";
import { CampaignTimeline, RedemptionLag, SelectionBias } from "@/components/eda/campaigns";
import { Explorer } from "@/components/eda/explorer";
import { CategoryExplorer, DepartmentRanking } from "@/components/eda/products";
import { Concentration, Spread } from "@/components/eda/shoppers";
import { HabitGrid, HistoryBands } from "@/components/eda/signals";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { eda } from "@/lib/data";

export default function DataExplorationView() {
  return (
    <div className="space-y-16">
      <PageHeader
        eyebrow="Workspace"
        title="Data exploration"
        ground="mint"
        cast={["eggs", "potatoes", "soda"]}
        badges={<ProvenanceBadge kind="real" detail="aggregates only" />}
        description="Two years of real shopping: 2.6 million receipt lines from 2,500 households. Filter it, turn it, and see what each pattern meant for the model."
        meta={<Period>Relative days 1–711 (102 weeks), US dollars</Period>}
      />
      <Caveat title="patterns, not causes">
        These charts describe what happened. They do not show that a campaign, or a recent purchase, caused the next one.
      </Caveat>

      <Section id="time" title="Sales over time" description="Choose a department and everything in this section follows.">
        <Explorer eda={{ totals: eda.totals, departments: eda.departments, filters: eda.filters, weekly: eda.weekly, clock: eda.clock, privacy: eda.privacy, holidays: eda.calendar.holidays }} />
      </Section>

      <Section id="calendar" title="Days that stand out">
        <Caveat level="note" title="weekdays are inferred">
          dunnhumby does not state dates or weekdays. They are worked out from the two holiday seasons below, and the year is not known.
        </Caveat>
        <CalendarGrid calendar={eda.calendar} />
        <MonthStart month={eda.month_days} />
      </Section>

      <Section id="shoppers" title="Who shops">
        <div className="grid gap-6 2xl:grid-cols-2">
          <Spread distributions={eda.distributions} minimum={eda.privacy.min_households} />
          <Concentration curve={eda.concentration} households={eda.totals.households} />
        </div>
      </Section>

      <Section id="products" title="What they buy">
        <DepartmentRanking departments={eda.departments} />
        <CategoryExplorer categories={eda.categories} history={eda.history} />
      </Section>

      <Section id="campaigns" title="Campaigns and coupons">
        <CampaignTimeline campaigns={eda.campaigns} />
        <div className="grid gap-6 2xl:grid-cols-2">
          <SelectionBias exposure={eda.exposure} />
          <RedemptionLag redemption={eda.redemption} />
        </div>
      </Section>

      <Section id="signals" title="What predicts a purchase" description="Target A asks whether a household buys a category's own brand within 30 days of an offer. These two patterns carry most of the answer.">
        <HistoryBands history={eda.history} training={eda.training} />
        <HabitGrid grid={eda.habit_grid} base={eda.training.base_rate} />
      </Section>
    </div>
  );
}
