import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KnowledgeMapExplorer } from "@/components/knowledge-map/knowledge-map-explorer";
import { ButtonLink } from "@/components/ui/button";
import rawData from "@/data/knowledge-map.json";
import type { KnowledgeMapDataset } from "@/lib/knowledge-map";

const DATA = rawData as KnowledgeMapDataset;

export const metadata: Metadata = {
  title: "Graphify knowledge map",
  description:
    "Live interactive Graphify knowledge graph connecting 35 frontend audit documents, the project README, and 198 code and config files.",
};

export default function KnowledgeMapPage() {
  const m = DATA.meta;
  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div className="max-w-3xl space-y-2">
          <p className="eyebrow text-muted-foreground">Graphify architecture &amp; audit map · commit {m.commit}</p>
          <h1 className="text-3xl font-semibold sm:text-5xl">Graphify knowledge map</h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            Every frontend audit document, project README section, and Python/Next.js module linked into one live interactive
            graph. Search symbols, isolate communities, drag nodes, or switch to the 36-cluster ring and hierarchy tree.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/app/overview" variant="secondary" size="sm">
            Analytics workspace
          </ButtonLink>
          <ButtonLink href="/methodology" variant="secondary" size="sm">
            Methodology
          </ButtonLink>
        </div>
      </header>

      <section aria-label="Knowledge graph summary" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Nodes", value: m.nodeCount.toLocaleString("en-US") },
          { label: "Edges", value: m.edgeCount.toLocaleString("en-US") },
          { label: "Communities", value: String(m.communityCount) },
          { label: "Hyperedges", value: String(m.hyperedgeCount) },
          { label: "Extracted links", value: `${m.extractedPct}%` },
        ].map((stat) => (
          <div key={stat.label} className="rounded-card border border-border-subtle bg-surface px-4 py-3">
            <p className="eyebrow text-muted-foreground">{stat.label}</p>
            <p className="tabular mt-1 font-display text-2xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </section>

      <Suspense
        fallback={
          <div className="rounded-card border border-border-subtle bg-surface p-8 text-sm text-muted-foreground">
            Loading interactive knowledge graph…
          </div>
        }
      >
        <KnowledgeMapExplorer />
      </Suspense>

      <p className="text-xs text-muted-foreground">
        Built with Graphify over 35 frontend audit documents, the README, and 198 code/config files ({m.cutoffDocs} cut-off audit
        documents). Contains repository documentation and code-structure metadata only — no licensed dataset values.{" "}
        <Link href="/methodology" className="underline hover:no-underline">
          Read the project methodology
        </Link>
        .
      </p>
    </div>
  );
}
