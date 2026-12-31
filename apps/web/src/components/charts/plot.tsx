"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { linear } from "./scale";

/** The width an element really has, so charts are drawn in true pixels and their text is never stretched. */
export function useWidth<T extends HTMLElement>(initial = 760) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, Math.round(e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** What a chart says about one of its values. */
export type Reading = { value: string; note: string; more?: string };

type Reader = {
  n: number;
  read: (i: number) => Reading | null;
  /** the position under the pointer, or null */
  at: (e: PointerEvent<HTMLDivElement>) => number | null;
  onPick?: (i: number) => void;
  /** what the left and right keys move by, and the up and down keys */
  across?: number;
  down?: number;
  label: string;
};

/**
 * The cursor every chart shares: a mouse, a finger or the arrow keys move it, and a screen reader hears the value
 * it lands on. A finger opens a value with a tap, or by sliding sideways, and it closes on a second tap, a tap
 * elsewhere, a scroll or Escape. Spread `props` on the chart's box and render `notes` beside it.
 */
export function useReader({ n, read, at, onPick, across = 1, down = 1, label }: Reader) {
  const [active, setActive] = useState<number | null>(null);
  const [byTouch, setByTouch] = useState(false);
  const [spoken, setSpoken] = useState("");
  const box = useRef<HTMLDivElement>(null);
  /** this finger just closed the value it tapped: its last small moves must not open it again */
  const closing = useRef(false);
  const hint = useId();

  useEffect(() => {
    if (active === null || !byTouch) return;
    const close = () => setActive(null);
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", close);
    };
  }, [active, byTouch]);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const i = at(e);
    const touch = e.pointerType === "touch";
    if (e.type === "pointerdown") {
      setByTouch(touch);
      closing.current = touch && i === active;
      setActive(closing.current ? null : i);
    } else if (!touch || !closing.current) setActive(i);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return setActive(null);
    const step = { ArrowRight: across, ArrowDown: down, ArrowLeft: -across, ArrowUp: -down, PageDown: 10, PageUp: -10 }[e.key];
    let next: number;
    if (step) next = active === null ? (step > 0 ? 0 : n - 1) : active + step;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else {
      if ((e.key === "Enter" || e.key === " ") && active !== null && onPick) {
        e.preventDefault();
        onPick(active);
      }
      return;
    }
    e.preventDefault();
    next = Math.min(n - 1, Math.max(0, next));
    setActive(next);
    const r = read(next);
    setSpoken(r ? `${r.note}: ${r.value}${r.more ? `, ${r.more}` : ""}` : "No value");
  };
  return {
    active,
    setActive,
    props: {
      ref: box,
      role: "group",
      "aria-roledescription": "chart",
      "aria-label": label,
      "aria-describedby": hint,
      tabIndex: 0,
      onKeyDown,
      onBlur: () => setActive(null),
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: (e: PointerEvent) => e.pointerType === "mouse" && setActive(null),
    } as const,
    notes: (
      <>
        <p id={hint} className="sr-only">
          Use the arrow keys to read the values{onPick ? " and Enter to choose one" : ""}. The same values are in the table below.
        </p>
        <p role="status" className="sr-only">
          {spoken}
        </p>
      </>
    ),
  };
}

/** The value under the cursor, in a bubble that never leaves the chart. */
export function Bubble({ reading, x, y, width }: { reading: Reading; x: number; y: number; width: number }) {
  return (
    <div
      aria-hidden
      className="bubble"
      style={{ left: Math.min(width - 12, Math.max(12, x)), top: y - 12, transform: `translate(${x < 120 ? "-12px" : x > width - 120 ? "calc(-100% + 12px)" : "-50%"}, -100%)` }}
    >
      <strong>{reading.value}</strong>
      {reading.note}
      {reading.more ? <span className="block opacity-80">{reading.more}</span> : null}
    </div>
  );
}

type Drawing = { inner: number; high: number; /** of a position */ x: (i: number) => number; /** of a value on the x axis, when `at` is given */ across: (v: number) => number; y: (v: number) => number; active: number | null };

/**
 * An interactive plot. Its positions along x are evenly spaced, or lie where `at` puts them. The pointer, a tap or
 * the arrow keys read the nearest one. `children` draw the marks.
 */
export function Plot({
  label,
  height = 300,
  n,
  yTicks,
  yMax,
  yMin = 0,
  yText,
  xTicks,
  read,
  topOf,
  onPick,
  line = false,
  at,
  left = 58,
  xTitle,
  yTitle,
  children,
}: {
  /** what the chart shows, for screen readers */
  label: string;
  height?: number;
  n: number;
  yTicks: readonly number[];
  yMax: number;
  yMin?: number;
  yText: (v: number) => string;
  /** at a position, or at a value of the x axis when `at` is given */
  xTicks: readonly { i: number; text: string }[];
  /** the words for one position; null when there is nothing there */
  read: (i: number) => Reading | null;
  /** where the bubble points, as a value on the y axis */
  topOf: (i: number) => number | null;
  onPick?: (i: number) => void;
  /** points sit on the positions (lines) instead of between them (bars) */
  line?: boolean;
  at?: { values: readonly number[]; domain: readonly [number, number] };
  left?: number;
  xTitle?: string;
  yTitle?: string;
  children: (d: Drawing) => ReactNode;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const top = yTitle ? 36 : 14;
  const inner = width - left - 14;
  const high = height - top - (xTitle ? 56 : 34);
  const across = linear(at?.domain ?? [0, 1], [0, inner]);
  const x = (i: number) => (at ? across(at.values[i]!) : line ? (inner * i) / (n - 1) : (inner * (i + 0.5)) / n);
  const y = (v: number) => high - ((v - yMin) / (yMax - yMin || 1)) * high;
  const nearest = (e: { clientX: number; currentTarget: Element }) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - left;
    if (at) return at.values.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0);
    return Math.min(n - 1, Math.max(0, line ? Math.round((px / inner) * (n - 1)) : Math.floor((px / inner) * n)));
  };

  const { active, props, notes } = useReader({ n, read, at: nearest, onPick, label });

  // labels that would touch their neighbour are left out; the last one always stays
  const tickX = (t: { i: number }) => (at ? across(t.i) : x(t.i));
  const half = (t: { text: string }) => t.text.length * 3.5 + 4;
  const shown = xTicks.reduceRight<typeof xTicks[number][]>((kept, t) => (kept[0] && tickX(t) + half(t) > tickX(kept[0]) - half(kept[0]) ? kept : [t, ...kept]), []);

  const reading = active === null ? null : read(active);
  const tip = active === null ? null : topOf(active);
  return (
    <div ref={ref} className="relative min-w-0">
      <div
        {...props}
        className={cn("touch-pan-y select-none rounded-md", onPick && "cursor-pointer")}
        onClick={(e) => onPick?.(nearest(e))}
      >
        <svg width={width} height={height} aria-hidden className="block max-w-full overflow-visible">
          <g transform={`translate(${left} ${top})`}>
            {yTicks.map((t) => (
              <g key={t} transform={`translate(0 ${y(t)})`}>
                <line x2={inner} stroke="var(--border-subtle)" />
                <text x={-10} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[13px] tabular">
                  {yText(t)}
                </text>
              </g>
            ))}
            {shown.map((t) => (
              <text key={`${t.i}-${t.text}`} x={tickX(t)} y={high + 24} textAnchor="middle" className="fill-muted-foreground text-[13px]">
                {t.text}
              </text>
            ))}
            {yTitle ? (
              <text x={4 - left} y={-20} className="fill-foreground text-[13.5px] font-semibold">
                {yTitle}
              </text>
            ) : null}
            {xTitle ? (
              <text x={inner / 2} y={high + 48} textAnchor="middle" className="fill-foreground text-[13.5px] font-semibold">
                {xTitle}
              </text>
            ) : null}
            {active !== null && (line || at) ? <line x1={x(active)} x2={x(active)} y1={0} y2={high} stroke="var(--border-control)" /> : null}
            {children({ inner, high, x, across, y, active })}
          </g>
        </svg>
      </div>
      {reading ? <Bubble reading={reading} x={left + x(active!)} y={top + (tip === null ? high * 0.4 : y(tip))} width={width} /> : null}
      {notes}
    </div>
  );
}

/** A column from its baseline to its value: round at the value, square at the baseline, up or down. */
export function Column({ x, w, from, to, fill, opacity }: { x: number; w: number; from: number; to: number; fill: string; opacity?: number }) {
  const h = Math.abs(to - from);
  if (h < 0.4) return null;
  const r = Math.min(4, w / 2, h) * (to < from ? 1 : -1);
  const c = Math.abs(r);
  return <path d={`M${x} ${from}V${to + r}Q${x} ${to} ${x + c} ${to}H${x + w - c}Q${x + w} ${to} ${x + w} ${to + r}V${from}z`} fill={fill} opacity={opacity} className="transition-[opacity] duration-[var(--motion-fast)]" />;
}

/** A line through the known points; a withheld value leaves a gap instead of a made-up bridge. */
export function linePath(values: readonly (number | null)[], x: (i: number) => number, y: (v: number) => number) {
  let pen = false;
  return values
    .map((v, i) => {
      if (v === null) {
        pen = false;
        return "";
      }
      const cmd = `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
      return cmd;
    })
    .join("");
}

/** What each colour stands for. */
export function Key({ items, className }: { items: readonly { color: string; text: string; line?: boolean }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-1", className)}>
      {items.map((k) => (
        <li key={k.text} className="flex items-center gap-2">
          <span aria-hidden className={cn("shrink-0 rounded-sm", k.line ? "h-1 w-5" : "size-3.5")} style={{ background: k.color }} />
          {k.text}
        </li>
      ))}
    </ul>
  );
}
