import {
  Activity,
  BookOpen,
  ChartNoAxesCombined,
  Calculator,
  ChartScatter,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  provenance?: "real" | "synthetic";
};
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/app/overview", label: "Overview", short: "Overview", icon: LayoutDashboard },
      { href: "/app/data-exploration", label: "Data exploration (EDA)", short: "EDA", icon: ChartScatter },
      { href: "/app/target-a", label: "Target A — Trade-up", short: "Target A", icon: ChartNoAxesCombined, provenance: "real" },
      { href: "/app/campaign-planner", label: "Campaign planner", short: "Planner", icon: SlidersHorizontal, provenance: "real" },
      { href: "/app/target-b", label: "Target B — Membership (SYNTHETIC)", short: "Target B", icon: FlaskConical, provenance: "synthetic" },
    ],
  },
  {
    label: "Model intelligence",
    items: [
      { href: "/app/explainability", label: "Explainability", short: "Explain", icon: Gauge },
      { href: "/app/scoring", label: "Scoring playground", short: "Scoring", icon: Calculator },
    ],
  },
  {
    label: "Trust & operations",
    items: [
      { href: "/app/data-quality", label: "Data quality", short: "Data", icon: ShieldCheck },
      { href: "/app/system", label: "System health", short: "System", icon: Activity },
      { href: "/methodology", label: "Methodology", short: "Method", icon: BookOpen },
    ],
  },
];

/**
 * The sections of each long page, for the sidebar's "On this page" links: [section id, short name], in
 * page order. src/app/workspace-structure.test.tsx fails when a page and its list drift apart.
 */
export const SECTIONS: Record<string, readonly (readonly [string, string])[]> = {
  "/app/target-a": [
    ["definition", "What is predicted"],
    ["kpis", "Test-fold performance"],
    ["models", "Model comparison"],
    ["ranking", "Ranking and calibration"],
    ["segments", "Habitual and new buyers"],
    ["rolling", "Rolling-origin check"],
    ["drivers", "What drives the score"],
    ["premium", "Premium definitions"],
    ["limits", "Limitations"],
  ],
  "/app/target-b": [
    ["kpis", "Test-fold performance"],
    ["why", "Why the labels are synthetic"],
    ["generator", "Simulation design"],
    ["data", "Simulated membership"],
    ["models", "Model comparison"],
    ["drivers", "Planted drivers"],
    ["checks", "Integrity checks"],
    ["limits", "Limitations"],
  ],
  "/app/campaign-planner": [
    ["scenario", "Choose a cut-off"],
    ["margin", "What it could be worth"],
    ["method", "How it is made"],
    ["waves", "Campaign waves"],
    ["buyers", "Habitual and new buyers"],
  ],
  "/app/explainability": [
    ["semantics", "Reading a contribution"],
    ["global", "Global importance"],
    ["example", "Worked example"],
    ["target-b", "Target B (SYNTHETIC)"],
  ],
  "/app/data-exploration": [
    ["time", "Sales over time"],
    ["calendar", "Days that stand out"],
    ["shoppers", "Who shops"],
    ["products", "What they buy"],
    ["campaigns", "Campaigns and coupons"],
    ["signals", "What predicts a purchase"],
  ],
  "/app/data-quality": [
    ["source", "Source dataset"],
    ["lineage", "Lineage"],
    ["tables", "Canonical tables"],
    ["checks", "Integrity checks"],
    ["cleaning", "Cleaning decisions"],
    ["missing", "Feature missingness"],
  ],
};

export const NAV_ITEMS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));

export function findNav(pathname: string) {
  return NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
}
