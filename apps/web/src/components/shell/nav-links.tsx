"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { findNav, NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const here = findNav(pathname)?.item;
  return (
    <nav aria-label="Workspace">
      <ul className="space-y-1.5">
        {NAV.map((item) => {
          const active = item === here;
          const Icon = item.icon;
          const synthetic = item.provenance === "synthetic";
          const name = [item.label, item.target, synthetic && "(SYNTHETIC)"].filter(Boolean).join(" ");
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? (pathname === item.href ? "page" : "true") : undefined}
                aria-label={collapsed ? name : undefined}
                title={collapsed ? name : undefined}
                className={cn(
                  "min-h-12 gap-3 px-3 text-left",
                  active ? "key w-full justify-start font-bold" : "flex items-center rounded-control font-medium transition-[background-color] duration-[var(--motion-fast)] hover:bg-current/12 active:bg-current/20",
                  collapsed && "justify-center px-0",
                )}
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                {collapsed ? null : (
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
                    <span>{item.label}</span>
                    {item.target ? (
                      <span className={cn("rounded-md border px-1.5 text-[0.8125rem] font-bold leading-5", synthetic ? "border-dashed border-target-b bg-target-b-tint text-target-b-deep" : "border-target-a bg-target-a-tint text-[#134a9f]")}>
                        {item.target}
                        {synthetic ? ", SYNTHETIC" : ""}
                      </span>
                    ) : null}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
