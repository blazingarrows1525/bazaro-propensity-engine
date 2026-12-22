"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Workspace" className="space-y-6">
      {NAV.map((g) => (
        <div key={g.label}>
          <p className={cn("mb-2 px-3 text-sm font-medium opacity-75", collapsed && "sr-only")}>{g.label}</p>
          <ul className="space-y-1">
            {g.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "min-h-11 gap-3 px-3 text-left",
                      active ? "key w-full justify-start font-bold" : "flex items-center rounded-control font-medium transition-[background-color] duration-[var(--motion-fast)] hover:bg-current/12 active:bg-current/20",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <Icon aria-hidden className="size-5 shrink-0" />
                    {collapsed ? null : (
                      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5">
                        <span>{item.provenance === "synthetic" ? "Target B — Membership" : item.label}</span>
                        {item.provenance === "synthetic" ? (
                          <span
                            className={cn(
                              "rounded-md border border-dashed border-target-b bg-target-b-tint px-1.5 text-sm font-bold leading-5 text-target-b-deep",
                            )}
                          >
                            SYNTHETIC
                          </span>
                        ) : null}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
