import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { PageStage, PageTop } from "@/components/shell/page-top";
import { ButtonLink } from "@/components/ui/button";
import { Slab } from "@/components/ui/tilt";
import { Wobbler } from "@/components/ui/wobbler";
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
    <PageStage>
      <PageTop
        ground="mint"
        cast={["peas", "wrap", "soda"]}
        title="The whole project as one interactive graph"
        lead="Every source file, document, design decision and audit finding of this project, joined by the links between them. Built with graphify. Drag, zoom and search it; a click on any node shows its neighbours and opens its source on GitHub."
      >
          <div className="flex flex-wrap gap-x-3 gap-y-4 pb-2">
            <ButtonLink href={`${summary.pagesUrl}graph.html`} {...NEW_TAB}>
              Open the interactive graph
              <ArrowUpRight aria-hidden className="size-4" />
            </ButtonLink>
            <ButtonLink href={summary.pagesUrl} variant="secondary" {...NEW_TAB}>
              Overview and tree view
              <ArrowUpRight aria-hidden className="size-4" />
            </ButtonLink>
          </div>
      </PageTop>
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
      <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div aria-hidden className="rail" />
          <div className="grid gap-x-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {STATS.map(([value, label]) => (
              <Wobbler key={label} list sign="flex h-full flex-col px-5 pb-6 pt-4">
                <dt className="order-2">{label}</dt>
                <dd className="order-1 text-[2.6rem] font-extrabold leading-none tracking-[-0.035em] [font-stretch:115%]">{value}</dd>
              </Wobbler>
            ))}
          </div>
          <p className="mt-8 text-muted-foreground">
            Built at commit{" "}
            <a className="font-mono underline hover:no-underline" href={`${summary.repo}/commit/${summary.builtAt}`} {...NEW_TAB}>
              {summary.builtAt}
            </a>{" "}
            from <code>docs/knowledge-map/</code>. The graph is graphify&apos;s own viewer; only its links to GitHub were added.
          </p>
        </div>

        <Slab lean={4} className="overflow-hidden">
        <a href={`${summary.pagesUrl}graph.html`} {...NEW_TAB} className="block">
          <Image
            src="/graphify/knowledge-map.svg"
            alt="The 36 largest of the 94 communities on a ring, sized by their number of nodes and joined by the links between them. Opens the interactive graph."
            width={1800}
            height={2100}
            unoptimized
            className="h-auto w-full"
          />
        </a>
        </Slab>
      </div>

      <section aria-labelledby="communities" className="mt-20 space-y-5">
        <h2 id="communities" className="text-[1.75rem] font-extrabold tracking-[-0.022em] sm:text-4xl">Largest communities</h2>
        <p className="max-w-3xl text-muted-foreground">
          Graphify groups the graph into communities from its links alone. Each one has a wiki page in the repository listing
          its members, their sources and how it connects to the rest.
        </p>
        <ul className="grid grid-cols-1 gap-x-4 gap-y-5 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {summary.topCommunities.map((c) => (
            <li key={c.name}>
              <a
                href={blob(c.wiki)}
                {...NEW_TAB}
                className="key key-plain min-h-13 w-full justify-between! px-5 py-2 text-left"
              >
                <span>{c.name}</span>
                <span className="shrink-0 font-normal tabular">{c.nodes} nodes</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="read-more" className="mt-20 space-y-4">
        <h2 id="read-more" className="text-[1.75rem] font-extrabold tracking-[-0.022em] sm:text-4xl">Read more on GitHub</h2>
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
    </PageStage>
  );
}
