"use client";

import { RotateCcw, RotateCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { watchView } from "@/components/ui/in-view";
import { useReducedMotion } from "@/components/ui/use-motion";
import { cn } from "@/lib/utils";
import { Bubble, useReader, useWidth, type Reading } from "./plot";
import { onRamp, PLUMS, RAMP, ramp } from "./scale";
import type { Tower, TowerData, TowerNames, Towers } from "./towers";

type Names = readonly string[];
type Props = {
  /** what the chart shows and its main point, for a screen reader */
  label: string;
  /** the names beside the plate and in front of it; "" leaves one out */
  rows: Names;
  cols: Names;
  /** what the rows and the columns are */
  rowsTitle?: string;
  colsTitle?: string;
  /** many long names in front: at an angle */
  slant?: boolean;
  data: TowerData;
  read: (tower: Tower) => Reading;
  /** a value in a cell of the flat view */
  text: (v: number) => string;
  /** the row or column that keeps its colour */
  row?: number | null;
  col?: number | null;
  onPick?: (tower: Tower) => void;
  /** stripes: simulated data */
  striped?: boolean;
  ground?: "mint" | "sky" | "salmon" | "lilac" | "rose";
  /** what tapping a tower does, if it does more than read it */
  hint?: string;
  /** the flat view, if it is not a heatmap */
  flat?: ReactNode;
  /** a lower window: one or two rows on a page for reading */
  low?: boolean;
  className?: string;
};

/**
 * A grid of numbers as 3D towers, with the same grid flat for whoever prefers it. The flat view comes first for
 * people who asked for less motion, and replaces the towers where 3D cannot run. The arrow keys read both.
 */
export function TowerChart(props: Props) {
  const calm = useReducedMotion();
  const [chosen, setChosen] = useState<"3d" | "flat" | null>(null);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const flat = failed || (chosen ?? (calm ? "flat" : "3d")) === "flat";
  const other = failed ? null : (
    <button type="button" className="key key-plain min-h-11 px-4" onClick={() => setChosen(flat ? "3d" : "flat")}>
      {flat ? "See it in 3D" : "Flat view"}
    </button>
  );
  if (!flat) return <Plate {...props} still={calm} onFail={fail} other={other} />;
  return (
    <div className={cn("space-y-4 p-4 sm:p-7", props.className)}>
      {props.flat ?? <Heatmap {...props} />}
      {other}
    </div>
  );
}

const cellOf = (i: number, across: number): Tower => ({ row: Math.floor(i / across), col: i % across });

function Plate({ label, rows, cols, rowsTitle, colsTitle, slant, data, read, row = null, col = null, onPick, striped = false, ground = "sky", hint, still, onFail, other, low = false, className }: Props & { still: boolean; onFail: () => void; other: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const live = useRef<Towers | null>(null);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<{ tower: Tower; x: number; y: number } | null>(null);
  const [box, width] = useWidth<HTMLDivElement>();
  const latest = useRef({ data, row, col, onPick });
  const names = JSON.stringify({ rows, cols, rowsTitle, colsTitle, slant }); // the plate is laid again only when its names change
  const { active, props, notes } = useReader({
    n: rows.length * cols.length,
    down: cols.length,
    label,
    read: (i) => read(cellOf(i, cols.length)),
    at: () => null, // the towers find what is under the pointer themselves
    ...(onPick ? { onPick: (i: number) => onPick(cellOf(i, cols.length)) } : {}),
  });

  useEffect(() => {
    let cancelled = false;
    const el = canvas.current;
    if (!el) return;
    // the 3D code is fetched when the chart comes near the window
    const io = watchView(el, (near) => {
      if (!near) return;
      io.disconnect();
      void import("./towers")
        .then(async ({ Towers: Live, prepare }) => {
          await prepare();
          if (cancelled || !words.current) return;
          const towers = new Live(el, words.current, JSON.parse(names) as TowerNames, { hover: (tower, at) => setHover(tower ? { tower, ...at } : null), pick: (t) => latest.current.onPick?.(t), lost: onFail }, still, striped);
          live.current = towers;
          towers.set(latest.current.data);
          towers.look(latest.current.row, latest.current.col);
          setReady(true);
        })
        .catch(() => cancelled || onFail()); // no 3D here: the flat view shows the same grid
    }, { rootMargin: "400px" });
    return () => {
      cancelled = true;
      io.disconnect();
      live.current?.dispose();
      live.current = null;
      setReady(false);
    };
  }, [names, onFail, still, striped]);
  useEffect(() => {
    latest.current = { data, row, col, onPick };
  });
  useEffect(() => live.current?.set(data), [data]);
  useEffect(() => live.current?.look(row, col), [row, col]);
  useEffect(() => live.current?.show(active === null ? null : cellOf(active, cols.length)), [active, cols.length]);

  return (
    <div {...props} data-towers={ready ? "live" : "waiting"} className={cn("relative isolate rounded-2xl text-foreground", className)} style={{ background: `var(--${ground})` } as CSSProperties}>
      <div ref={box} className="relative">
        <canvas ref={canvas} aria-hidden className={cn("block w-full cursor-grab touch-pan-y active:cursor-grabbing", low ? "h-80 sm:h-[27rem]" : "h-96 sm:h-[34rem]")} />
        <div ref={words} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />
        {hover ? <Bubble reading={read(hover.tower)} x={hover.x} y={hover.y} width={width} /> : null}
      </div>
      <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pb-4 sm:-mt-7 sm:px-6 sm:pb-5">
        <p className="font-medium">Drag to turn it. {hint ?? "Tap a tower to read it."}</p>
        <div className="flex gap-2.5">
          <button type="button" className="key key-plain size-11" aria-label="Turn left" onClick={() => live.current?.turn(-0.45)}>
            <RotateCcw aria-hidden className="size-5" />
          </button>
          <button type="button" className="key key-plain size-11" aria-label="Turn right" onClick={() => live.current?.turn(0.45)}>
            <RotateCw aria-hidden className="size-5" />
          </button>
          {other}
        </div>
      </div>
      {notes}
    </div>
  );
}

function Heatmap({ label, rows, cols, rowsTitle, colsTitle, data, read, text, row = null, col = null, onPick, striped = false }: Props) {
  const across = cols.length;
  const steps = striped ? PLUMS : RAMP;
  const most = data.top ?? (Math.max(...data.values.flat().map((v) => v ?? 0)) || 1);
  const { active, props, notes } = useReader({
    n: rows.length * across,
    down: across,
    label,
    read: (i) => read(cellOf(i, across)),
    // a finger keeps its first cell as the target while it slides, so look at what is really under it
    at: (e) => {
      const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
      return cell ? Number(cell.dataset.cell) : null;
    },
    ...(onPick ? { onPick: (i: number) => onPick(cellOf(i, across)) } : {}),
  });
  const r = active === null ? null : read(cellOf(active, across));
  const dense = across > 12;
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-md pb-1">
        <div {...props} className={cn("grid gap-[3px] rounded-md", dense ? "min-w-[46rem]" : across > 6 && "min-w-[38rem]")} style={{ gridTemplateColumns: `minmax(3rem, max-content) repeat(${across}, minmax(0, 1fr))` }}>
          {data.values.flatMap((cells, w) => [
            <span key={`r${w}`} aria-hidden className="self-center pr-2 font-semibold leading-tight">{rows[w]}</span>,
            ...cells.map((v, h) => {
              const i = w * across + h;
              const on = active === i;
              const shade = data.shades?.[w]?.[h] ?? (v ?? 0) / most;
              const out = (row !== null && row !== w) || (col !== null && col !== h);
              return (
                <span
                  key={i}
                  aria-hidden
                  data-cell={i}
                  onClick={onPick ? () => onPick({ row: w, col: h }) : undefined}
                  className={cn("grid place-items-center rounded-md font-semibold tabular transition-[scale,opacity] duration-[var(--motion-base)] ease-[var(--ease-spring)]", dense ? "h-10 text-[0.6875rem]" : "h-14 text-[0.9375rem]")}
                  style={{ background: v === null ? "var(--surface-sunken)" : ramp(shade, steps), color: v === null ? undefined : onRamp(shade, steps), opacity: out ? 0.25 : 1, scale: on ? 1.2 : 1, zIndex: on ? 1 : undefined, outline: on ? "3px solid var(--accent-gold)" : striped ? "2px dashed var(--target-b)" : undefined }}
                >
                  {v === null ? "" : text(v)}
                </span>
              );
            }),
          ])}
          <span aria-hidden className="pr-2 text-sm font-extrabold leading-tight">{rowsTitle}</span>
          {cols.map((name, h) => (
            <span key={h} aria-hidden className={cn("text-center leading-tight text-muted-foreground", dense ? "overflow-visible whitespace-nowrap text-[0.8125rem]" : "text-sm")}>
              {name}
            </span>
          ))}
        </div>
      </div>
      {colsTitle ? <p aria-hidden className="text-center text-sm font-extrabold">{colsTitle}</p> : null}
      <p aria-hidden className="min-h-6">
        {r ? (
          <>
            <strong>{r.value}</strong> {r.note}
            {r.more ? <span className="text-muted-foreground">, {r.more}</span> : null}
          </>
        ) : (
          <span className="text-muted-foreground">Point at a cell or tap it to read it. Darker is more.</span>
        )}
      </p>
      {notes}
    </div>
  );
}
