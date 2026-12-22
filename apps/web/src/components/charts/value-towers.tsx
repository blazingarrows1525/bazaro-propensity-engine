"use client";

import { useMemo, type ComponentProps } from "react";
import { format, type Fmt } from "./chart-format";
import { TowerChart } from "./tower-chart";
import type { TowerData } from "./towers";

type Grid<T> = readonly (readonly T[])[];

/**
 * 3D towers for the pages that are drawn on the server: they pass plain values, words and the name of a number
 * format, since no function can cross to the browser. Every tower carries its value; tapping one says the rest.
 */
export function ValueTowers({ values, unit, notes, more, top, level, shades, colors, marks = true, ...chart }: Omit<ComponentProps<typeof TowerChart>, "data" | "read" | "text" | "row" | "col" | "onPick"> & Pick<TowerData, "top" | "level" | "shades" | "colors"> & {
  values: Grid<number | null>;
  unit: Fmt;
  /** what each tower is, in words */
  notes: Grid<string>;
  /** what else there is to say about it */
  more?: Grid<string | null>;
  /** the value on top of each tower */
  marks?: boolean;
}) {
  const data = useMemo<TowerData>(
    () => ({ values, ...(top ? { top } : {}), ...(level ? { level } : {}), ...(shades ? { shades } : {}), ...(colors ? { colors } : {}), ...(marks ? { marks: values.map((r) => r.map((v) => (v === null ? null : format(unit, v)))) } : {}) }),
    [values, unit, top, level, shades, colors, marks],
  );
  return (
    <TowerChart
      {...chart}
      data={data}
      text={(v) => format(unit, v)}
      read={({ row, col }) => {
        const v = values[row]![col]!;
        const extra = more?.[row]?.[col];
        return { value: v === null ? "not measured" : format(unit, v), note: notes[row]![col]!, ...(extra ? { more: extra } : {}) };
      }}
    />
  );
}
