import { cn } from "@/lib/utils";

export type Variant = "primary" | "secondary" | "ghost";
export type Size = "sm" | "md" | "lg";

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
