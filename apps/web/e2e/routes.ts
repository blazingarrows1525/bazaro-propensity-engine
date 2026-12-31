/** A sentence in the chart kit's own code: a script that carries it carries the charts. */
export const CHART_MARK = "Use the arrow keys to read the values";
export const PUBLIC_URL = process.env.PUBLIC_URL ?? "http://localhost:3001";

export const ROUTES = [
  { path: "/", name: "landing", h1: /^Send coupons to the right shoppers\.$/ },
  { path: "/app/overview", name: "overview", h1: /^The shop on one page$/ },
  { path: "/app/data-exploration", name: "data-exploration", h1: /^Shopping data \(EDA\)$/ },
  { path: "/app/target-a", name: "target-a", h1: /^Coupon model$/ },
  { path: "/app/campaign-planner", name: "campaign-planner", h1: /^Plan a campaign$/ },
  { path: "/app/target-b", name: "target-b", h1: /^Membership test$/ },
  { path: "/methodology", name: "methodology", h1: /^How it works$/ },
] as const;

export const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 375, 360, 320] as const;
