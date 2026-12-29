import { BookOpen, Calculator, ChartNoAxesCombined, ChartScatter, FlaskConical, LayoutDashboard, SlidersHorizontal, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** which target of the brief it is about */
  target?: "Target A" | "Target B";
  provenance?: "real" | "synthetic";
};

/** The four pages behind "How it works": one entry in the menu, tabs on the pages themselves. */
export const HOW = [
  { href: "/app/explainability", label: "What drives a score" },
  { href: "/methodology", label: "The method" },
  { href: "/app/data-quality", label: "Data checks" },
  { href: "/app/system", label: "System" },
] as const;

export const NAV: readonly NavItem[] = [
  { href: "/app/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/app/data-exploration", label: "Shopping data (EDA)", icon: ChartScatter },
  { href: "/app/target-a", label: "Own-brand model", icon: ChartNoAxesCombined, target: "Target A", provenance: "real" },
  { href: "/app/campaign-planner", label: "Plan a campaign", icon: SlidersHorizontal, provenance: "real" },
  { href: "/app/scoring", label: "Try a score", icon: Calculator },
  { href: "/app/target-b", label: "Membership model", icon: FlaskConical, target: "Target B", provenance: "synthetic" },
  { href: HOW[0].href, label: "How it works", icon: BookOpen },
];

/**
 * The sections of each long page, for the sidebar's "On this page" links: [section id, short name], in
 * page order. src/app/workspace-structure.test.tsx fails when a page and its list drift apart.
 */
export const SECTIONS: Record<string, readonly (readonly [string, string])[]> = {
  "/app/target-a": [
    ["kpis", "Goals of the brief"],
    ["ranking", "The ranked list"],
    ["rolling", "Campaign waves"],
    ["segments", "Habit or new"],
    ["drivers", "What it listens to"],
    ["premium", "What is premium"],
    ["limits", "Limits"],
  ],
  "/app/target-b": [
    ["kpis", "How well it does"],
    ["data", "Who joins"],
    ["signups", "When they join"],
    ["models", "Four models"],
    ["drivers", "Planted and found"],
    ["why", "Real or made up"],
    ["checks", "Integrity checks"],
    ["limits", "Limits"],
  ],
  "/app/campaign-planner": [
    ["scenario", "Your list"],
    ["margin", "What it is worth"],
    ["offers", "Every offer"],
    ["method", "How sure is this"],
  ],
  "/app/explainability": [
    ["example", "One score"],
    ["global", "All scores"],
    ["target-b", "Target B (SYNTHETIC)"],
  ],
  "/app/data-exploration": [
    ["numbers", "Twelve numbers"],
    ["week", "An average week"],
    ["years", "Two years"],
    ["shoppers", "Who shops"],
    ["value", "Who brings the sales"],
    ["baskets", "What shares a basket"],
    ["campaigns", "Who got campaigns"],
    ["coupons", "Who used coupons"],
    ["signals", "What predicts a purchase"],
  ],
  "/methodology": [
    ["problem", "Two questions"],
    ["target-a", "Target A"],
    ["target-b", "Target B (SYNTHETIC)"],
    ["splits", "Past and future"],
    ["premium", "What is premium"],
    ["models", "Models and calibration"],
    ["metrics", "Three measures"],
    ["explanations", "Explanations"],
    ["uplift", "Not uplift"],
    ["transfer", "What carries over"],
  ],
  "/app/data-quality": [
    ["lineage", "Where numbers come from"],
    ["checks", "Integrity checks"],
    ["missing", "Gaps in the data"],
    ["tables", "Tables and source"],
  ],
};

const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The menu entry a page belongs to, and the page's own name where that differs. */
export function findNav(pathname: string): { item: NavItem; page: string | null } | null {
  const how = HOW.find((h) => under(pathname, h.href));
  const item = how ? NAV.find((i) => i.href === HOW[0].href) : NAV.find((i) => under(pathname, i.href));
  return item ? { item, page: how?.label ?? null } : null;
}
