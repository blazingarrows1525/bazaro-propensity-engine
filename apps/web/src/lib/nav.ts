import {
  Activity,
  BookOpen,
  ChartNoAxesCombined,
  Calculator,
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

export const NAV_ITEMS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));

export function findNav(pathname: string) {
  return NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
}
