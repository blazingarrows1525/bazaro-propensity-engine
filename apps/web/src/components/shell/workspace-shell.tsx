"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ApiStatus } from "@/components/shell/api-status";
import { BrandMark, Wordmark } from "@/components/shell/brand";
import { NavLinks } from "@/components/shell/nav-links";
import { SectionLinks } from "@/components/shell/section-links";
import type { StageData } from "@/components/stage/stage";
import { StageProvider } from "@/components/stage/stage-provider";
import { Sheet } from "@/components/ui/sheet";
import { findNav } from "@/lib/nav";
import { cn } from "@/lib/utils";

const KEY = "bazaro.sidebar.collapsed";
const EVENT = "bazaro-sidebar";
let memoryFlag = false; // used when localStorage is unavailable

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return memoryFlag;
  }
}
function subscribe(cb: () => void) {
  const onEvent = () => {
    memoryFlag = !memoryFlag;
    cb();
  };
  window.addEventListener(EVENT, onEvent);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, onEvent);
    window.removeEventListener("storage", cb);
  };
}

const NO_DATA: StageData = { rates: null, tenths: null, layerNames: [] };

/** `sections`: show the "On this page" links. Off where the data is withheld: of those pages only the method keeps its sections. */
export function WorkspaceShell({ children, sections: whole = true, stage = NO_DATA }: { children: ReactNode; sections?: boolean; /** what the groceries in the page headers know */ stage?: StageData }) {
  const pathname = usePathname();
  const sections = whole || pathname === "/methodology";
  // The first page is never faded in: an element that starts at opacity 0 is not counted as the
  // largest paint until the next main-thread paint (after hydration), which held LCP back by about
  // 2.5 s on throttled mobile. Only later client-side route changes fade.
  const [firstPath] = useState(pathname);
  const [navigated, setNavigated] = useState(false);
  if (!navigated && pathname !== firstPath) setNavigated(true);
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  // where focus goes when the drawer closes: the menu button, or the heading a section link jumped to
  const afterMenu = useRef<HTMLElement>(null);
  const current = findNav(pathname);
  // what sticks below the bar on top needs its real height: it grows with a reader's larger text
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--header", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggle = () => {
    try {
      window.localStorage.setItem(KEY, collapsed ? "0" : "1");
    } catch {
      /* storage unavailable: the toggle still works for this page view */
    }
    window.dispatchEvent(new Event(EVENT));
  };

  const openMenu = () => {
    afterMenu.current = menuButton.current;
    setMobileOpen(true);
  };
  const jump = (id: string) => {
    const heading = document.getElementById(`${id}-title`);
    if (heading) {
      heading.tabIndex = -1;
      afterMenu.current = heading;
    }
    setMobileOpen(false);
  };

  return (
    <>
    <a
      href="#main"
      className="sr-only z-50 rounded-control bg-foreground px-3 py-2 text-background focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
    >
      Skip to content
    </a>
    <StageProvider data={stage} wideOnly>
    <div className="flex min-h-dvh">

      {/* desktop sidebar */}
      <aside
        className={cn(
          "on-dark sticky top-0 z-[2] hidden h-dvh shrink-0 flex-col overflow-hidden bg-foreground text-white transition-[width] duration-[var(--motion-base)] ease-[var(--ease-standard)] motion-reduce:transition-none lg:flex",
          collapsed ? "w-18" : "w-68",
        )}
        aria-label="Sidebar"
        id="workspace-sidebar"
      >
        <div className={cn("flex h-18 items-center", collapsed ? "justify-center" : "px-5")}>
          {collapsed ? (
            <Link href="/" aria-label="Bazaro Propensity Engine, home" className="rounded-control">
              <BrandMark />
            </Link>
          ) : (
            <Wordmark />
          )}
        </div>
        <div data-nav-scroll className={cn("min-h-0 flex-1 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
          <NavLinks collapsed={collapsed} />
          {sections && !collapsed ? <SectionLinks /> : null}
        </div>
        <div className={cn("border-t border-white/20 p-2", collapsed ? "flex justify-center" : "")}>
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="workspace-sidebar"
            className="inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-white/85 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <PanelLeftOpen aria-hidden className="size-4" /> : <PanelLeftClose aria-hidden className="size-4" />}
            {collapsed ? null : "Collapse"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header ref={bar} className="sticky top-0 z-30 bg-surface shadow-[inset_0_-4px_0_#cdd6ea,0_10px_22px_-14px_rgb(10_16_64/0.55)]">
          {/* Phones: fixed two rows (menu + breadcrumb, then labels). Wider: one row. The breadcrumb has
              a zero flex basis and the status keeps a minimum width, so at normal text sizes the row never
              wraps and a changing API status cannot shift the page. With enlarged text (WCAG 1.4.4) the
              labels wrap onto a second line instead of pushing the page sideways. */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 pb-3 pt-2 sm:flex sm:min-h-16 sm:flex-wrap sm:gap-x-4 sm:px-6 lg:px-8">
            <button
              ref={menuButton}
              type="button"
              onClick={openMenu}
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              className="key key-plain mb-1 size-11 lg:hidden"
            >
              <Menu aria-hidden className="size-5" />
            </button>
            <nav aria-label="Breadcrumb" className="min-w-0 flex-1 overflow-hidden">
              <ol className="flex items-center gap-1.5 text-muted-foreground">
                <li className="hidden sm:block">
                  <Link href="/app/overview" className="hover:text-foreground">
                    Workspace
                  </Link>
                </li>
                {current ? (
                  <>
                    <li aria-hidden className="hidden sm:block">
                      <ChevronRight className="size-3.5" />
                    </li>
                    {current.page ? (
                      <>
                        <li className="hidden whitespace-nowrap xl:block">{current.item.label}</li>
                        <li aria-hidden className="hidden xl:block">
                          <ChevronRight className="size-3.5" />
                        </li>
                      </>
                    ) : null}
                    {/* the SYNTHETIC label stands beside the name, so a narrow bar shortens the name, never the label (V-23) */}
                    <li className="flex min-w-0 items-center gap-2 font-medium text-foreground" aria-current="page">
                      <span className="truncate">{current.page ?? current.item.label}</span>
                      {current.item.provenance === "synthetic" ? (
                        <span className="shrink-0 rounded-control border border-dashed border-target-b bg-target-b-tint px-1.5 text-[0.75rem] font-bold leading-5 text-target-b-deep">SYNTHETIC</span>
                      ) : null}
                    </li>
                  </>
                ) : null}
              </ol>
            </nav>
            <div className="col-span-2 flex max-w-full flex-wrap items-center gap-2 sm:col-span-1">
              <span className="whitespace-nowrap rounded-full bg-surface-sunken px-3 py-1 text-sm font-medium">
                Research prototype
              </span>
              <ApiStatus />
            </div>
          </div>
        </header>

        {/* below 1024 px this drawer is the only navigation: its wordmark leads home, as the desktop sidebar's does (V-06) */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen} title="Bazaro workspace" heading={<Wordmark />} description="Workspace navigation" returnFocus={afterMenu}>
          <div className="px-3 py-4">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
            {sections ? <SectionLinks onNavigate={jump} /> : null}
          </div>
        </Sheet>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[88rem] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          {/* keyed by route: the fade replays on each later page change while <main> itself stays, so focus can land on it */}
          <div key={pathname} data-page className={cn("[&_.panel]:relative [&_.panel]:z-[2]", navigated && "page-in")}>
            {children}
          </div>
        </main>
        <footer className="relative z-[2] px-4 pb-6 pt-4 text-sm text-muted-foreground sm:px-6 lg:px-8 xl:pr-52">
          {/* the right-hand room is the motion button's */}
          Research prototype on the dunnhumby <i>Complete Journey</i> data (US grocer, relative days, USD). Target A is
          REAL; Target B is SYNTHETIC; propensity is not uplift. Not a Bazaro production system.
        </footer>
      </div>
    </div>
    </StageProvider>
    </>
  );
}
