import type { ComponentProps, CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** A slider whose handle is a raised key. A native range input, so arrow keys, Home, End and touch work as usual. */
export function Range({ value, min, max, onValue, className, ...rest }: { value: number; min: number; max: number; onValue: (value: number) => void } & Omit<ComponentProps<"input">, "value" | "min" | "max" | "type" | "onChange">) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onValue(Number(e.target.value))}
      className={cn("cut-range", className)}
      style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      {...rest}
    />
  );
}
