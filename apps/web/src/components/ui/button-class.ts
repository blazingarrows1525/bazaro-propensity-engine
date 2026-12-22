import { cn } from "@/lib/utils";

export type Variant = "primary" | "secondary" | "ink" | "ghost";
export type Size = "sm" | "md" | "lg";

/**
 * Raised keys (`.key` in globals.css): marigold for the one thing to do next, white for the rest, ink on
 * marigold or busy grounds. `ghost` stays flat, for actions that should not compete.
 */
const variants: Record<Variant, string> = {
  primary: "key group/btn",
  secondary: "key key-plain group/btn",
  ink: "key key-ink group/btn",
  ghost:
    "group/btn inline-flex items-center justify-center gap-2 rounded-control font-medium select-none text-center text-foreground " +
    "transition-[background-color] duration-[var(--motion-fast)] hover:bg-surface-muted active:bg-border-subtle disabled:cursor-not-allowed disabled:opacity-60",
};
const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3.5 text-[0.9375rem]",
  md: "min-h-11 px-4 text-base",
  lg: "min-h-13 px-6 text-[1.0625rem] sm:min-h-14 sm:text-lg",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(variants[variant], sizes[size], className);
}
