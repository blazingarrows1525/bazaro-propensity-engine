import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import summary from "@/data/graphify.json";

/**
 * The project's Graphify knowledge map. The numbers and community list come from
 * apps/web/src/data/graphify.json, written by scripts/diagrams/build_graphify_site.py from
 * docs/knowledge-map (tests/test_graphify_site.py keeps it in step). The interactive graph itself is
 * graphify's own viewer, published on GitHub Pages: it is 1.8 MB with its data inline, so this page
 * links to it rather than loading it, and adds no client code of its own.
 */
export const metadata: Metadata = {
  title: "Project knowledge map (Graphify)",
  description: "The code, documents and audit findings of the Bazaro Propensity Engine as one interactive graph.",
};

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;
const blob = (path: string) => `${summary.repo}/blob/master/${path}`;

const STATS: [string, string][] = [
  [summary.nodes.toLocaleString("en-US"), "nodes: files, functions, decisions and audit findings"],
  [summary.links.toLocaleString("en-US"), "links between them"],
  [String(summary.communities), "communities found in the links"],
];

const READ_MORE: [string, string][] = [
  ["Community wiki, one page per community", blob("docs/knowledge-map/wiki/index.md")],
  ["Graph report: hubs and surprising links", blob("docs/knowledge-map/GRAPH_REPORT.md")],
  ["Every bug, the code it changed and the test that guards it", blob("docs/knowledge-map/README.md#every-bug-the-code-it-changed-and-the-test-that-guards-it")],
  ["How the map was built", blob("docs/knowledge-map/README.md#how-it-was-built")],
  ["The map in the README", `${summary.repo}#graphify-knowledge-map`],
];

export default function GraphifyPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <header className="space-y-5">
          <p className="eyebrow text-muted-foreground">Project map · built with graphify</p>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">The whole project as one interactive graph</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Every source file, document, design decision and audit finding of this project, joined by the links between them.
            In the graph you can drag, zoom and search, and a click on any node shows its neighbours and opens its source on
            GitHub.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={`${summary.pagesUrl}graph.html`} {...NEW_TAB}>
              Open the interactive graph
              <ArrowUpRight aria-hidden className="size-4" />
            </ButtonLink>
            <ButtonLink href={summary.pagesUrl} variant="secondary" {...NEW_TAB}>
              Overview and tree view
              <ArrowUpRight aria-hidden className="size-4" />
            </ButtonLink>
          </div>
          <dl className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            {STATS.map(([value, label]) => (
              <div key={label} className="rounded-card border border-border-subtle bg-surface px-4 py-3">
                <dt className="sr-only">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                <dd className="text-sm text-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            Built at commit{" "}
            <a className="font-mono underline hover:no-underline" href={`${summary.repo}/commit/${summary.builtAt}`} {...NEW_TAB}>
              {summary.builtAt}
            </a>{" "}
            from <code>docs/knowledge-map/</code>. The graph is graphify&apos;s own viewer; only its links to GitHub were added.
          </p>
        </header>

        <a
          href={`${summary.pagesUrl}graph.html`}
          {...NEW_TAB}
          className="block overflow-hidden rounded-card border border-border-subtle bg-surface hover:border-border-control"
        >
          <Image
            src="/graphify/knowledge-map.svg"
            alt="The 36 largest of the 94 communities on a ring, sized by their number of nodes and joined by the links between them. Opens the interactive graph."
            width={1800}
            height={2100}
            unoptimized
            className="h-auto w-full"
          />
        </a>
      </div>

      <section aria-labelledby="communities" className="mt-14 space-y-4">
        <h2 id="communities" className="text-2xl font-semibold">Largest communities</h2>
        <p className="max-w-3xl text-muted-foreground">
          Graphify groups the graph into communities from its links alone. Each one has a wiki page in the repository listing
          its members, their sources and how it connects to the rest.
        </p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {summary.topCommunities.map((c) => (
            <li key={c.name}>
              <a
                href={blob(c.wiki)}
                {...NEW_TAB}
                className="flex min-h-12 items-center justify-between gap-3 rounded-control border border-border-subtle bg-surface px-4 py-2 hover:bg-surface-muted active:bg-border-subtle"
              >
                <span>{c.name}</span>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{c.nodes} nodes</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="read-more" className="mt-12 space-y-3">
        <h2 id="read-more" className="text-2xl font-semibold">Read more on GitHub</h2>
        <ul className="space-y-1">
          {READ_MORE.map(([label, href]) => (
            <li key={href}>
              <a className="inline-block py-1.5 underline hover:no-underline" href={href} {...NEW_TAB}>
                {label}
                <span aria-hidden>{"\u2060"}</span>
                <ArrowUpRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
