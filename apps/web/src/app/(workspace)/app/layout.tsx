import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { PRODUCTS } from "@/components/stage/cast";
import { eda, WITHHELD } from "@/lib/data";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// what a grocery in a page header says when it is picked up
const rates = WITHHELD ? null : PRODUCTS.map((p) => eda.categories.find((c) => c.key === p.category)?.rate ?? 0);
const stage = { rates, tenths: null, layerNames: [] };

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceShell sections={!WITHHELD} stage={stage}>
      {children}
    </WorkspaceShell>
  );
}
