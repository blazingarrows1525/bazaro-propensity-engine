import { featureName } from "@/lib/feature-names";

const PLAIN: Record<string, string> = {
  cc_premium_lines_ever: "How often they bought our brand in this category",
  cc_premium_recency_days: "How long ago they last bought it",
  comm_premium_spend_share_365: "How strong our brand is in this category",
  comm_n_buyers_365: "How many households buy this category",
  cc_recency_days: "How long ago they last bought in this category",
  cc_premium_spend_share_365: "How much of their spending here is our brand",
  cc_premium_spend_share_90: "How much of their spending here is our brand (last 90 days)",
  cc_n_lines_365: "How much they buy in this category",
  cc_n_baskets_90: "How often they bought here in the last 90 days",
  cc_n_baskets_365: "How often they buy in this category",
  cc_has_history: "If they bought in this category before",
  cc_premium_line_share_ever: "How much of their basket here is our brand",
};
/** What a fact the model looks at is, for somebody who does not know the model. */
export const plainFact = (feature: string) => PLAIN[feature] ?? featureName(feature);
