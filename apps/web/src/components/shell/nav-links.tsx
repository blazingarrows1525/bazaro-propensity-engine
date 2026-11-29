"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Workspace" className="space-y-5">
      {NAV.map((g) => (
        <div key={g.label}>
          <p className={cn("eyebrow mb-1.5 px-3 text-muted-foreground", collapsed && "sr-only")}>{g.label}</p>
          <ul className="space-y-0.5">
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
                      "flex min-h-10 items-center gap-3 rounded-control px-3 text-sm transition-[background-color,color,opacity] duration-[var(--motion-fast)] ease-[var(--ease-standard)]",
                      active ? "bg-foreground font-medium text-background active:opacity-90" : "text-foreground hover:bg-surface-muted active:bg-border-subtle",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <Icon aria-hidden className="size-4 shrink-0" />
                    {collapsed ? null : (
                      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5">
                        <span>{item.provenance === "synthetic" ? "Target B — Membership" : item.label}</span>
                        {item.provenance === "synthetic" ? (
                          <span
                            className={cn(
                              "rounded-control px-1 text-[0.65rem] font-semibold leading-4 tracking-wide",
                              active ? "bg-background/15 text-background" : "bg-target-b-tint text-target-b-deep",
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
