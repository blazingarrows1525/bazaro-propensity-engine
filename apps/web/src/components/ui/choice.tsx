"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One choice out of a few, as a row of keys: the chosen one stays pressed in. Native radio buttons underneath,
 * so arrow keys, forms and screen readers work as usual.
 */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  hideLabel = false,
  small = false,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
  hideLabel?: boolean;
  small?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={cn("mb-2 font-semibold", hideLabel && "sr-only")}>{label}</legend>
      <div className="flex flex-wrap gap-x-2 gap-y-3 pb-1.5">
        {options.map((o) => (
          <label key={o.value} className={cn("key key-plain cursor-pointer px-3.5", small ? "min-h-9 text-[0.9375rem]" : "min-h-11")}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
