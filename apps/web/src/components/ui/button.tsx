import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { useKeepFocusWhileBusy } from "./use-keep-focus";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

/**
 * Rest, hover (pointer devices only), pressed, focus (global ring) and disabled/busy states.
 * The press nudges down 1 px and the `.nudge` arrow slides on hover; both are off under reduced motion.
 */
const base =
  "group/btn inline-flex items-center justify-center gap-2 rounded-control font-medium select-none text-center " +
  "transition-[background-color,border-color,box-shadow,transform] duration-[var(--motion-fast)] ease-[var(--ease-standard)] " +
  "active:translate-y-px motion-reduce:active:translate-y-0 " +
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0";
const variants: Record<Variant, string> = {
  primary: "bg-foreground text-background hover:bg-[#22325a] hover:shadow-[var(--elevation-1)] active:bg-[#0d1529] active:shadow-none",
  secondary: "border border-border-control bg-surface text-foreground hover:bg-surface-muted active:bg-border-subtle",
  ghost: "text-foreground hover:bg-surface-muted active:bg-border-subtle",
};
const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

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

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
