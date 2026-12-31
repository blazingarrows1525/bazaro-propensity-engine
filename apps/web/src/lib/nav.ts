import { BookOpen, ChartNoAxesCombined, FlaskConical, LayoutDashboard, Megaphone, ShoppingBasket, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; /** everything on the page is simulated */ synthetic?: boolean };

export const NAV: readonly NavItem[] = [
  { href: "/app/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/app/data-exploration", label: "Shopping data (EDA)", icon: ShoppingBasket },
  { href: "/app/target-a", label: "Coupon model", icon: ChartNoAxesCombined },
  { href: "/app/campaign-planner", label: "Plan a campaign", icon: Megaphone },
  { href: "/app/target-b", label: "Membership test", icon: FlaskConical, synthetic: true },
  { href: "/methodology", label: "How it works", icon: BookOpen },
];

/** The menu entry a page belongs to. */
export const findNav = (pathname: string) => NAV.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`)) ?? null;
