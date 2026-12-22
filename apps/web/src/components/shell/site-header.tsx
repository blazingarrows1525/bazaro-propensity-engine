"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useRef, useState } from "react";
import { Wordmark } from "@/components/shell/brand";
import { ButtonLink } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useActiveSection } from "./use-active-section";

const LINKS = [
  { href: "/#objectives", label: "Product" },
  { href: "/#evidence", label: "Model evidence" },
  { href: "/app/data-exploration", label: "Explore the data" },
  { href: "/methodology", label: "Methodology" },
  { href: "/graphify", label: "Graphify" },
];

/** The header is the top shelf edge: a white rail across the page, with the links on it like price tickets. */
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const active = useActiveSection();
  const current = (l: (typeof LINKS)[number]) => (active === l.label || pathname === l.href ? "true" : undefined);
  return (
    <header className="sticky top-0 z-30 bg-surface shadow-[inset_0_-4px_0_#cdd6ea,0_10px_22px_-14px_rgb(10_16_64/0.55)]">
      <a href="#main" className="sr-only z-50 rounded-control bg-foreground px-3 py-2 text-background focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <div className="mx-auto flex min-h-16 max-w-[92rem] items-center justify-between gap-x-4 px-4 pb-1 sm:px-8 lg:flex-wrap">
        <Wordmark />
        <nav aria-label="Main" className="hidden flex-wrap items-center lg:flex xl:gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current(l)}
              className="relative inline-flex min-h-11 items-center whitespace-nowrap rounded-control px-3 font-medium transition-colors duration-[var(--motion-fast)] after:absolute after:inset-x-3 after:bottom-1 after:h-1 after:origin-left after:scale-x-0 after:rounded-full after:bg-gold after:transition-transform after:duration-[var(--motion-base)] hover:bg-surface-sunken hover:after:scale-x-100 active:bg-surface-muted aria-[current=true]:font-bold aria-[current=true]:after:scale-x-100"
            >
              {l.label}
            </Link>
          ))}
          <ButtonLink href="/app/overview" size="sm" className="mb-1 ml-3 whitespace-nowrap">
            Open workspace
          </ButtonLink>
        </nav>
        <button
          ref={menuButton}
          type="button"
          className="key key-plain mb-1 size-11 lg:hidden"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-haspopup="dialog"
        >
          <Menu aria-hidden className="size-5" />
        </button>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Menu" side="right" description="Site navigation" returnFocus={menuButton}>
        <nav aria-label="Main" className="flex flex-col gap-1 p-4">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current(l)}
              onClick={() => setOpen(false)}
              className="inline-flex min-h-12 items-center rounded-control px-3 text-lg font-medium hover:bg-surface-sunken active:bg-surface-muted aria-[current=true]:bg-surface-muted aria-[current=true]:font-bold"
            >
              {l.label}
            </Link>
          ))}
          <ButtonLink href="/app/overview" size="lg" className="mt-4" onClick={() => setOpen(false)}>
            Open workspace
          </ButtonLink>
        </nav>
      </Sheet>
    </header>
  );
}
