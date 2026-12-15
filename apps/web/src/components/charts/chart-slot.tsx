"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";

/** A chart whose code could not be loaded (offline, a stale tab) never takes the page down with it. */
class ChartBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p className="grid h-full place-items-center rounded-control bg-surface-sunken px-6 text-center text-sm text-muted-foreground">
        This chart could not be loaded. Reload the page to try again; the data table has the same values.
      </p>
    );
  }
}

/** The empty plot while its code arrives: the grid it will have, so nothing moves and nothing flashes. */
export function ChartGhost() {
  return <div aria-hidden data-chart-ghost className="chart-ghost h-full" />;
}

/**
 * Reserves a chart's box and mounts it when the box comes near the viewport. The height is fixed from
 * the start, so nothing shifts when the chart appears.
 */
export function ChartSlot({ height, children }: { height: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || show) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShow(true), 0);
      return () => window.clearTimeout(id);
    }
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        setShow(true);
        io.disconnect();
      }
    }, { rootMargin: "500px" });
    io.observe(el);
    return () => io.disconnect();
  }, [show]);
  // Recharts draws some layers into <g> portal containers. React puts its focus listeners on every
  // portal container, and Chromium then treats those <g> elements as Tab stops (V-05) that a tap
  // focuses (V-04). They are not controls: keep them out of the Tab order as they appear.
  useEffect(() => {
    const el = ref.current;
    if (!el || !show) return;
    const untab = () => {
      for (const g of el.querySelectorAll('g[class^="recharts-zIndex-layer"]:not([tabindex])')) g.setAttribute("tabindex", "-1");
    };
    untab();
    const mo = new MutationObserver(untab);
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [show]);
  return (
    <div ref={ref} style={{ height }} className="w-full">
      {show ? <ChartBoundary>{children}</ChartBoundary> : <ChartGhost />}
    </div>
  );
}
