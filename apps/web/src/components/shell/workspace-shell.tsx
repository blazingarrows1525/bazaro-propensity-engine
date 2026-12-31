"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Wordmark } from "@/components/shell/brand";
import { NavLinks } from "@/components/shell/nav-links";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** The frame of every page: the menu at the side, or behind a button on narrow screens, and nothing above the page itself. */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The first page is never faded in: an element that starts at opacity 0 is not counted as the
  // largest paint until the next main-thread paint (after hydration), which held LCP back by about
  // 2.5 s on throttled mobile. Only later client-side route changes fade.
  const [firstPath] = useState(pathname);
  const [navigated, setNavigated] = useState(false);
  if (!navigated && pathname !== firstPath) setNavigated(true);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-control bg-foreground px-3 py-2 text-background focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
        <div className="flex min-h-dvh">
          <aside aria-label="Sidebar" className="on-dark sticky top-0 z-[2] hidden h-dvh w-64 shrink-0 flex-col bg-foreground text-white lg:flex">
            <div className="flex h-18 items-center px-5">
              <Wordmark />
            </div>
            <div data-nav-scroll className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
              <NavLinks />
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 bg-surface px-4 pb-1 shadow-[inset_0_-4px_0_#cdd6ea,0_10px_22px_-14px_rgb(10_16_64/0.55)] sm:px-6 lg:hidden">
              <Wordmark />
              <button ref={menuButton} type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-haspopup="dialog" className="key key-plain mb-1 size-11">
                <Menu aria-hidden className="size-5" />
              </button>
            </header>
            <Sheet open={open} onOpenChange={setOpen} title="Menu" heading={<Wordmark />} description="All pages" returnFocus={menuButton}>
              <div className="px-3 py-4">
                <NavLinks onNavigate={() => setOpen(false)} />
              </div>
            </Sheet>

            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[84rem] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
              {/* keyed by route: the fade replays on each later page change while <main> itself stays, so focus can land on it */}
              <div key={pathname} data-page className={cn("[&_.panel]:relative [&_.panel]:z-[2]", navigated && "page-in")}>
                {children}
              </div>
            </main>
            <footer className="relative z-[2] px-4 pb-6 pt-2 text-sm text-muted-foreground sm:px-6 lg:px-8">
              Training project. Real shopping data from a US grocer (dunnhumby, <i>The Complete Journey</i>). The membership test is SYNTHETIC.
            </footer>
          </div>
        </div>
    </>
  );
}
