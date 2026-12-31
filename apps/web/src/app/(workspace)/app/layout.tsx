import type { Metadata } from "next";
import type { ReactNode } from "react";

/** The workspace stays out of search engines; the method page beside it does not. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
