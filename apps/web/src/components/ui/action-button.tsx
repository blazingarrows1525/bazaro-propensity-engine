"use client";

import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { buttonClass, type Size, type Variant } from "./button-class";
import { useKeepFocusWhileBusy } from "./use-keep-focus";

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  busy = false,
  disabled,
  children,
  ...props
}: Omit<ComponentProps<"button">, "ref"> & { variant?: Variant; size?: Size; /** request in flight: disabled, aria-busy, spinner; keeps keyboard focus */ busy?: boolean }) {
  const ref = useKeepFocusWhileBusy<HTMLButtonElement>(busy);
  return (
    <button ref={ref} type={type} className={buttonClass(variant, size, className)} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>
      {busy ? <LoaderCircle data-busy-icon aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /> : null}
      {children}
    </button>
  );
}
