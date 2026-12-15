"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useRef, useState } from "react";
import { Wordmark } from "@/components/shell/brand";
import { ButtonLink } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useActiveSection } from "./use-active-section";

const LINKS = [
  { href: "/#objectives", label: "Product" },
  { href: "/#evidence", label: "Model evidence" },
  { href: "/methodology", label: "Methodology" },
  { href: "/graphify", label: "Graphify" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = useActiveSection();
  const current = (label: string) => (active === label ? "true" : undefined);
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-background/95 backdrop-blur-sm">
      <a href="#main" className="sr-only z-50 rounded-control bg-foreground px-3 py-2 text-background focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <div className="mx-auto flex min-h-16 max-w-[1280px] items-center justify-between gap-x-4 px-4 sm:px-6 md:flex-wrap">
        <Wordmark />
        <nav aria-label="Main" className="hidden flex-wrap items-center md:flex lg:gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current(l.label)}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-control px-2 text-sm lg:px-3 decoration-2 underline-offset-[6px] hover:bg-surface-muted active:bg-border-subtle aria-[current=true]:font-medium aria-[current=true]:underline"
            >
              {l.label}
            </Link>
          ))}
          <ButtonLink href="/app/overview" size="sm" className="ml-1 whitespace-nowrap lg:ml-2">
            Open workspace
          </ButtonLink>
        </nav>
        <button
          ref={menuButton}
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-control border border-border-control hover:bg-surface-muted active:bg-border-subtle md:hidden"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-haspopup="dialog"
        >
          <Menu aria-hidden className="size-5" />
        </button>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Menu" side="right" description="Site navigation" returnFocus={menuButton}>
        <nav aria-label="Main" className="flex flex-col gap-1 p-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current(l.label)}
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 items-center rounded-control px-3 decoration-2 underline-offset-[6px] hover:bg-surface-muted active:bg-border-subtle aria-[current=true]:font-medium aria-[current=true]:underline"
            >
              {l.label}
            </Link>
          ))}
          <ButtonLink href="/app/overview" className="mt-2" onClick={() => setOpen(false)}>
            Open workspace
          </ButtonLink>
        </nav>
      </Sheet>
    </header>
  );
}
