"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { findNav, NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const here = findNav(usePathname());
  return (
    <nav aria-label="Pages">
      <ul className="space-y-1.5">
        {NAV.map((item) => {
          const active = item === here;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "min-h-12 gap-3 px-3 text-left",
                  active ? "key w-full justify-start font-bold" : "flex items-center rounded-control font-medium transition-[background-color] duration-[var(--motion-fast)] hover:bg-current/12 active:bg-current/20",
                )}
              >
                <item.icon aria-hidden className="size-5 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
                  {item.label}
                  {item.synthetic ? <span className="rounded-md border border-dashed border-target-b bg-target-b-tint px-1.5 text-[0.8125rem] font-bold leading-5 text-target-b-deep">SYNTHETIC</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
