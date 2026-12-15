import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { WITHHELD } from "@/lib/deployment";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell sections={!WITHHELD}>{children}</WorkspaceShell>;
}
