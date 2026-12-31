"use client";

import { useMemo, type ComponentProps } from "react";
import { Columns, type Column } from "./columns";
import { TowerChart } from "./tower-chart";
import type { TowerData } from "./towers";

const [GOLD, BLUE] = ["#ffb61e", "#1a5fd0"];

/** One row of 3D towers with its value on each, and the same numbers as plain columns in the flat view. */
export function Bars3D({ label, data, ground, synthetic = false, slant = false, onPick, hint }: { label: string; data: readonly Column[]; ground: ComponentProps<typeof TowerChart>["ground"]; synthetic?: boolean; /** many long names: at an angle */ slant?: boolean; /** what a tap does, by the number of the tower, and in words */ onPick?: (index: number) => void; hint?: string }) {
  const towers = useMemo<TowerData>(
    () => ({ values: [data.map((d) => d.value)], marks: [data.map((d) => d.text)], ...(synthetic ? {} : { colors: [data.map((d) => (d.main ? GOLD : BLUE))] }) }),
    [data, synthetic],
  );
  return (
    <TowerChart
      low
      slant={slant}
      striped={synthetic}
      {...(onPick ? { onPick: ({ col }) => onPick(col) } : {})}
      {...(hint ? { hint } : {})}
      ground={ground}
      label={`${label}: ${data.map((d) => `${d.name} ${d.text}`).join(", ")}.`}
      rows={[""]}
      cols={data.map((d) => d.name)}
      data={towers}
      text={(v) => data.find((d) => d.value === v)?.text ?? String(v)}
      read={({ col }) => ({ value: data[col]!.text, note: data[col]!.name, ...(data[col]!.under ? { more: data[col]!.under } : {}) })}
      flat={<Columns label={label} data={data} synthetic={synthetic} />}
    />
  );
}
