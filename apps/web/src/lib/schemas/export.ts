/**
 * Zod schemas for the allowlisted aggregate export (apps/web/src/data/generated/*.json, written by
 * scripts/export_web_data.py). They are applied at build time by src/lib/data: a renamed or
 * missing field fails `next build` instead of rendering NaN or a fake zero.
 */
import { z } from "zod";

const num = z.number().nullable();
const int = z.number().int().nullable();

export const Provenance = z.enum(["REAL", "SYNTHETIC", "EXTERNAL STUDY", "MIXED"]);
export type Provenance = z.infer<typeof Provenance>;

export const Meta = z.object({
  schema_version: z.literal(1),
  generated_at: z.string().nullable(),
  source_reports: z.array(z.string()),
  data_source: z.string(),
  provenance: Provenance,
  model_version: z.string().nullable(),
  model_version_status: z.enum(["manifest", "not_supplied", "not_applicable"]),
  evaluation_period: z.string(),
  definition_version: z.string().nullable().optional(),
});
export type Meta = z.infer<typeof Meta>;

export const Metrics = z.object({
  n: int.optional(),
  positives: int.optional(),
  base_rate: num.optional(),
  pr_auc: num.optional(),
  pr_auc_over_base_rate: num.optional(),
  roc_auc: num.optional(),
  top_decile_lift: num.optional(),
  ece: num.optional(),
});
export type Metrics = z.infer<typeof Metrics>;

const SplitFold = z.object({
  n: z.number().int(),
  positives: z.number().int(),
  base_rate: z.number(),
  min_cutoff: z.number().int(),
  max_cutoff: z.number().int(),
  outcome_days: z.tuple([z.number(), z.number()]),
  n_campaigns: z.number().int(),
});

const RollingRow = z.object({
  origin: z.number().int(),
  model: z.string(),
  train_rows: z.number().int(),
  eval_rows: z.number().int(),
  typeA_share: num,
  base_rate: num,
  mean_predicted: num,
  pr_auc: num,
  pr_auc_over_base_rate: num,
  top_decile_lift: num,
  ece: num,
});

const RollingSegment = z.object({
  origin: z.number().int(),
  model: z.string(),
  segment: z.string(),
  n: int,
  base_rate: num,
  pr_auc: num,
  top_decile_lift: num,
  ece: num,
});

export const TargetADoc = z.object({
  meta: Meta,
  definition: z.object({
    question: z.string(),
    window: z.string(),
    window_note: z.string(),
    grain: z.string(),
    outcome_proxy: z.string(),
    premium_status: z.string(),
    exposure_note: z.string(),
  }),
  label_stats: z.object({
    observations: z.number().int(),
    positives: z.number().int(),
    base_rate: z.number(),
    unique_campaigns: z.number().int(),
    unique_commodities: z.number().int(),
    censored_excluded: z.number().int(),
    max_day: z.number().int(),
    by_campaign_type: z.record(z.string(), z.record(z.string(), z.number())),
  }),
  split: z.object({ train: SplitFold, valid: SplitFold, test: SplitFold }),
  purge: z.record(z.string(), z.object({
    original_rows: z.number().int(), purged_rows: z.number().int(),
    retained_rows: z.number().int(), purged_positives: z.number().int(),
  })),
  horizon_days: z.number().int(),
  lightgbm_trees: z.number().int(),
  brief_targets: z.object({ pr_auc_over_base_rate: z.number(), top_decile_lift: z.number(), ece: z.number() }),
  models_test: z.array(Metrics.extend({ key: z.string(), display: z.string() })),
  deciles: z.array(z.object({
    decile: z.number().int(), n: z.number().int(), positives: z.number().int(), positive_rate: z.number(),
    lift: z.number(), cum_capture: z.number(), mean_score: z.number(),
  })).length(10),
  reliability: z.array(z.object({
    bin: z.number().int(), lo: z.number(), hi: z.number(), n: z.number().int(),
    mean_predicted: num, observed_rate: num,
  })),
  pr_curve: z.object({ kind: z.string(), points: z.array(z.object({ recall: z.number(), precision: z.number() })) }).nullable(),
  segments: z.array(z.object({
    key: z.string(), display: z.string(),
    logistic: Metrics.nullable(), lightgbm: Metrics.nullable(),
  })),
  rolling_protocol: z.object({
    origins: z.array(z.number().int()), outcome_window_days: z.string(), lightgbm_trees: z.number().int(),
    logistic_C: z.number(), calibration: z.string(),
  }),
  rolling: z.array(RollingRow),
  rolling_segments: z.array(RollingSegment),
  test_campaign_type_share: z.record(z.string(), z.number()),
  premium: z.object({
    definition_version: z.string(),
    price_reference_days: z.tuple([z.number(), z.number()]),
    protocol: z.string(),
    rows: z.array(z.object({
      key: z.string(), definition: z.string(), top_share: num, products_in_scope: z.number().int(),
      products_flagged: z.number().int(), unknown_product_share: num, unknown_purchase_line_share: num,
      rows: z.number().int(), positives: z.number().int(), base_rate: num, target_commodities: z.number().int(),
      campaigns: z.number().int(), validation: Metrics.nullable(),
    })),
  }),
  shap_top: z.array(z.object({ feature: z.string(), share: z.number() })),
  shap_sample_rows: z.number().int(),
});
export type TargetADoc = z.infer<typeof TargetADoc>;

export const PlannerPoint = z.object({
  share_pct: z.number().int().min(1).max(100),
  offers: z.number().int(),
  expected_purchases: z.number(),
  share_of_purchases: z.number(),
  hit_rate: z.number(),
  random_purchases: z.number(),
  lift_vs_random: z.number(),
});
export type PlannerPoint = z.infer<typeof PlannerPoint>;

export const PlannerDoc = z.object({
  meta: Meta,
  method: z.string(),
  caveat: z.string(),
  totals: z.object({ offers: z.number().int(), purchases: z.number().int(), base_rate: z.number() }),
  curve: z.array(PlannerPoint).length(100),
  waves: z.array(z.object({ origin: z.number().int(), wave: z.string(), n: z.number().int(), base_rate: num, top_decile_lift: num })),
  buyer_segments: z.array(Metrics.extend({ key: z.string(), display: z.string() })),
  offers: z.object({
    min_purchases: z.number().int(),
    left_out: z.object({ categories: z.number().int(), offers: z.number().int(), purchases: z.number().int() }),
    categories: z.array(z.object({
      key: z.string(), display: z.string(), offers: z.number().int(), households: z.number().int().min(10), purchases: z.number().int(),
      base_rate: z.number(), top_decile_lift: z.number(),
      /** offers and purchases in each tenth of the category's own ranked list, best scores first */
      tenths: z.array(z.tuple([z.number().int().min(10), z.number().int()])).length(10),
    })),
  }),
});
export type PlannerDoc = z.infer<typeof PlannerDoc>;

const Interval = z.tuple([z.number(), z.number()]).nullable().optional();

export const TargetBDoc = z.object({
  meta: Meta.extend({ provenance: z.literal("SYNTHETIC") }),
  banner: z.string().includes("SYNTHETIC"),
  provenance: z.record(z.string(), z.string()),
  generator: z.object({
    version: z.string(), seed: z.number().int(),
    program: z.object({ name: z.string(), launch_day: z.number(), data_end_day: z.number(), step_days: z.number(),
      scoring_step_days: z.number(), cancel_cycle_days: z.number() }),
    eligibility: z.object({ window_days: z.number(), min_baskets: z.number() }),
    offers: z.object({ first_day: z.number(), cadence_days: z.number(), share: z.number() }),
    drivers: z.array(z.object({ driver: z.string(), coefficient: z.number() })),
    hidden_taste_sd: z.number(), intercept: z.number(), launch_boost: z.number(),
    drive_window_days: z.tuple([z.number(), z.number()]), drive_boost: z.number(), offer_window_days: z.number(),
  }),
  offers: z.object({ offers_sent: z.number().int(), households_offered: z.number().int(), first_offer_day: z.number(),
    last_offer_day: z.number(), offer_rounds: z.number().int() }),
  membership: z.object({
    households: z.number().int(), status_at_end: z.record(z.string(), z.number().int()), joined_share: z.number(),
    signups_by_period: z.array(z.object({ period: z.string(), signups: z.number().int() })),
  }),
  behaviour_check: z.record(z.string(), z.record(z.string(), z.number())),
  labels: z.object({
    horizon_days: z.number().int(), rows: z.number().int(), positives: z.number().int(),
    by_scoring_day: z.array(z.object({ scoring_day: z.number().int(), eligible_non_members: z.number().int(),
      positives: z.number().int(), rate: z.number() })),
  }),
  folds: z.record(z.string(), z.object({
    rows: z.number().int(), positives: z.number().int(), base_rate: z.number(), unique_households: z.number().int(),
    unique_positive_households: z.number().int(), scoring_days: z.array(z.number().int()),
  })),
  split_boundaries: z.record(z.string(), z.number()),
  results: z.array(z.object({
    display: z.string(), test: Metrics, one_row_per_household_lift: num,
    pr_auc_95ci: Interval, top_decile_lift_95ci: Interval, bootstrap_replicates: z.number().int().nullable().optional(),
  })),
  gain_share_top10: z.array(z.object({ feature: z.string(), share: z.number() })),
  integrity_checks: z.array(z.object({ check: z.string(), passed: z.boolean(), violations: z.number().int(), detail: z.string() })),
  leakage_audit: z.array(z.object({ cutoff: z.number().int(), rows: z.number().int(), invariant: z.boolean() })),
  n_features: z.number().int(),
});
export type TargetBDoc = z.infer<typeof TargetBDoc>;

export const FeatureRow = z.object({
  feature: z.string(), family: z.string(), dtype: z.string().nullable(), definition: z.string().nullable(),
  null_rate: num, min: num, p50: num, max: num,
});
export type FeatureRow = z.infer<typeof FeatureRow>;

export const FeaturesDoc = z.object({
  meta: Meta,
  stats_population: z.string(),
  target_a: z.array(FeatureRow),
  target_b: z.array(FeatureRow),
  demo_vectors: z.object({
    label_text: z.string(),
    method: z.string(),
    provenance: z.literal("aggregate_medians"),
    target_a: z.object({ values: z.record(z.string(), z.number().nullable()) }),
    target_b: z.object({ values: z.record(z.string(), z.number().nullable()) }),
  }),
});
export type FeaturesDoc = z.infer<typeof FeaturesDoc>;

export const ExplainabilityDoc = z.object({
  meta: Meta,
  semantics: z.string(),
  global_target_a: z.array(z.object({ feature: z.string(), share: z.number() })),
  beeswarm_figure: z.literal("figures/shap_beeswarm_target_a.png"),
  target_b_gain_share: z.object({ provenance: z.literal("SYNTHETIC"), rows: z.array(z.object({ feature: z.string(), share: z.number() })) }),
  illustrative_example: z.union([
    z.object({
      available: z.literal(true), input: z.string(), model_version: z.string().nullable(), probability: z.number(),
      raw_log_odds: z.number(), base_log_odds: z.number(), n_missing_features: z.number().int(),
      reasons: z.array(z.object({ feature: z.string(), input_value: z.union([z.number(), z.string()]).nullable(),
        contribution_log_odds: z.number(), direction: z.enum(["raises", "lowers"]) })),
    }),
    z.object({ available: z.literal(false), reason: z.string() }),
  ]),
});
export type ExplainabilityDoc = z.infer<typeof ExplainabilityDoc>;

export const DataQualityDoc = z.object({
  meta: Meta,
  dataset: z.object({ name: z.string(), geography: z.string(), currency: z.string(), days: z.string(), licence_note: z.string() }),
  summary: z.object({ total_canonical_tables: z.number().int(), checks_run: z.number().int(), checks_failed: z.number().int(), all_passed: z.boolean() }),
  tables: z.array(z.object({ table: z.string(), rows: int, columns: z.number().int(), primary_key: z.string().nullable(),
    duplicate_keys: int, null_cells: z.number().int() })),
  checks: z.array(z.object({ check: z.string(), passed: z.boolean(), detail: z.string() })),
  observations: z.array(z.object({ observation: z.string(), count: z.number().int(), pct: z.number(), note: z.string() })),
  feature_missingness: z.object({
    no_history_rate: num, no_commodity_history_rate: num,
    by_family: z.array(z.object({ family: z.string(), features: z.number().int(), mean_null_rate: num, max_null_rate: num })),
    highest: z.array(z.object({ feature: z.string(), null_rate: num })),
  }),
  leakage_audit: z.object({ method: z.string(), cutoffs: z.array(z.number().int()), all_invariant: z.boolean() }),
});
export type DataQualityDoc = z.infer<typeof DataQualityDoc>;

export const UpliftDoc = z.object({
  meta: Meta.extend({ provenance: z.literal("EXTERNAL STUDY") }),
  statement: z.string(),
  average_treatment_effect: z.number(),
  rates: z.object({ treated: z.number(), control: z.number() }),
  split: z.object({ train: z.number().int(), valid: z.number().int(), test: z.number().int() }),
  best_model: z.string(),
  methods: z.array(z.object({ method: z.string(), uplift_at_30: num, uplift_at_30_95ci: Interval, qini_auc: num, qini_auc_95ci: Interval })),
  scenario_per_10000: z.record(z.string(), z.number()),
});
export type UpliftDoc = z.infer<typeof UpliftDoc>;

const cells = z.array(num);
const Histogram = z.object({ edges: z.array(z.number()), counts: z.array(int), median: z.number(), mean: z.number() })
  .refine((h) => h.edges.length === h.counts.length, "one count per bin");
const Spread = z.object({ p10: z.number(), p25: z.number(), median: z.number(), p75: z.number(), p90: z.number() });
const WeekSeries = z.object({ sales: cells.length(102), baskets: cells.length(102), households: cells.length(102), own_brand_share: cells.length(102) });
const WeekGrid = z.array(cells.length(24)).length(7);
const ExposureGroup = z.object({ households: z.number().int(), bought: z.number(), spend: Spread, own_brand_share: z.number(), bands: cells.length(11) });
const Exposure = z.object({ never: ExposureGroup, exposed: ExposureGroup, band_edges: z.array(z.number()).length(10) });
const Distributions = z.object({ household_spend: Histogram, household_baskets: Histogram, basket_value: Histogram, basket_lines: Histogram });
const Concentration = z.array(z.number()).length(101);
const MonthDays = z.object({ index: z.array(z.number()).length(31), low: z.array(z.number()).length(31), high: z.array(z.number()).length(31), days: z.array(z.number().int()).length(31),
  first_five: z.number(), rest: z.number(), middle: z.number(), last_week: z.number(), p_value: num });
const Redemption = z.object({ edges: z.array(z.number()), counts: z.array(int), median: z.number(), mean: z.number(), median_days: z.number(), households: z.number().int().min(10) });
const Fifths = z.array(cells.length(5)).length(5);
/** Households in five equal groups by how often they come (rows) and by what a trip is worth (columns). */
const Groups = z.object({
  trips: z.array(z.number()).length(5), basket: z.array(z.number()).length(5), households: z.array(z.array(z.number().int().min(10).nullable()).length(5)).length(5),
  sales_share: Fifths, own_brand_share: Fifths, exposed_share: Fifths, redeemed_share: Fifths, by_trips: z.array(z.number()).length(5), by_basket: z.array(z.number()).length(5),
  segments: z.array(z.object({ key: z.enum(["often_big", "often_small", "rare_big", "rare_small"]), households: z.number().int().min(10), sales_share: z.number(), own_brand_share: z.number(), exposed_share: z.number(), redeemed_share: z.number() })),
});
const Matrix = z.array(cells.length(10)).length(10);
const Pair = z.object({ a: z.string(), b: z.string(), baskets: z.number().int().min(500), share: z.number(), usual: z.number(), lift: z.number() });
const Habit = z.object({ rate: z.array(cells.length(4)).length(4), n: z.array(z.array(z.number().int()).length(4)).length(4) });
/** The KPIs of the Power BI report, for the store or one department. */
const Kpis = z.object({
  sales_per_week: z.number().int(), sales_year: z.number().int(), growth: z.number(), shelf_value: z.number().int(), discount: z.number().int(), discount_rate: z.number(), net: z.number().int(),
  trips_per_week: z.number(), days_between: z.number().int(), households: z.number().int().min(10), active: z.number().int().min(10), own_brand_households: z.number().int().min(10),
});
const Mailings = z.object({ mailings: z.number().int().min(30), used: z.number().int().min(10).nullable() });
/** One department, for every chart of the page. Its weeks and hours are in `weekly` and `clock`. */
const Slice = z.object({
  kpis: Kpis,
  calendar: z.array(cells.length(7)), month: MonthDays, distributions: Distributions, concentration: Concentration, groups: Groups,
  shelf: z.array(z.object({ name: z.string(), sales: z.number(), baskets: z.number().int(), households: z.number().int().min(10), own_brand_share: z.number() })).min(1),
  exposure: Exposure, redemption: Redemption.nullable(),
  signals: z.object({
    training: z.object({ rows: z.number().int().min(200), base_rate: z.number(), categories: z.number().int() }),
    history: z.array(z.object({ rate: num, n: z.number().int() })).length(9),
    habit: Habit,
  }).nullable(),
});

/** The cube behind the interactive EDA (src/bazaro/eda_cube.py). null = withheld: too few households. */
export const EdaDoc = z.object({
  meta: Meta.extend({ provenance: z.literal("REAL") }),
  privacy: z.object({ min_households: z.number().int().min(10), min_offers: z.number().int(), note: z.string() }),
  calendar_note: z.string(),
  totals: z.object({ lines: z.number().int(), baskets: z.number().int(), households: z.number().int(), sales: z.number().int(), days: z.literal(711),
    departments: z.number().int(), own_brand_share: z.number(), weekend_share: z.number() }),
  kpis: Kpis,
  store: z.object({ own_brand_share_without_fuel: z.number(), tenure_months: z.number() }),
  coupons: z.object({ mailings: z.number().int(), used: z.number().int(), reached: z.number().int(), users: z.number().int(),
    types: z.array(Mailings.extend({ type: z.enum(["TypeA", "TypeB", "TypeC"]), campaigns: z.number().int(), smaller: Mailings, bigger: Mailings })).length(3) }),
  departments: z.array(z.object({ key: z.string(), name: z.string(), sales: z.number(), baskets: z.number().int(), households: z.number().int().min(10), own_brand_share: z.number(), discount_rate: z.number() })),
  filters: z.array(z.string()),
  weekly: z.object({ weeks: z.array(z.number().int()).length(102), starts: z.array(z.number().int()).length(102), by_department: z.record(z.string(), WeekSeries) }),
  clock: z.object({ weekdays: z.array(z.string()).length(7), weeks: z.tuple([z.number(), z.number()]), by_department: z.record(z.string(), z.object({ sales: WeekGrid, baskets: WeekGrid })) }),
  calendar: z.object({ first_day: z.object({ month: z.number().int(), day: z.number().int() }), offset: z.number().int(), days: z.number().int(),
    sales: z.array(cells.length(7)), withheld_days: z.array(z.number().int()), holidays: z.array(z.object({ day: z.number().int(), name: z.string() })) }),
  month_days: MonthDays,
  campaigns: z.array(z.object({ type: z.string(), start: z.number().int(), end: z.number().int(), households: z.number().int().min(10), redeemed: z.record(z.string(), int) })),
  distributions: Distributions,
  concentration: Concentration,
  exposure: Exposure,
  redemption: Redemption,
  training: z.object({ rows: z.number().int(), base_rate: z.number() }),
  history: z.array(z.object({ key: z.string(), name: z.string(), rate: z.number(), n: z.number().int() })).length(9),
  categories: z.array(z.object({ key: z.string(), name: z.string(), department: z.string(), n: z.number().int().min(500), rate: z.number(), habit: z.number(), by_history: cells.length(9), n_by_history: z.array(z.number().int()).length(9) })),
  habit_grid: Habit.extend({ rows: z.array(z.string()).length(4), columns: z.array(z.string()).length(4) }),
  groups: Groups,
  together: z.object({ departments: z.array(z.string()).length(10), share: Matrix, lift: Matrix }),
  pairs: z.record(z.string(), z.array(Pair)),
  full_weeks: z.tuple([z.number().int(), z.number().int()]),
  by_department: z.record(z.string(), Slice),
});
export type EdaDoc = z.infer<typeof EdaDoc>;
export type EdaSlice = z.infer<typeof Slice>;

export const IndexDoc = z.object({
  meta: Meta,
  documents: z.record(z.string(), Provenance),
  models: z.record(z.string(), z.object({ version: z.string().nullable(), status: z.string() })),
});
export type IndexDoc = z.infer<typeof IndexDoc>;
