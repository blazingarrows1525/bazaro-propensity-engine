import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonClass, type Size, type Variant } from "./button-class";

/*
 * Safe to use from server components: the styles and the link carry no client code. The interactive
 * button keeps its focus while busy, so it is a client module of its own (M-8).
 */
export { Button } from "./action-button";
export { buttonClass };

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
