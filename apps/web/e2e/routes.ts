/** A sentence in the chart kit's own code: a script that carries it carries the charts. */
export const CHART_MARK = "Use the arrow keys to read the values";
export const PUBLIC_URL = process.env.PUBLIC_URL ?? "http://localhost:3001";

export const ROUTES = [
  { path: "/", name: "landing", h1: /Turn retail signals/ },
  { path: "/methodology", name: "methodology", h1: /How the evidence is built/ },
  { path: "/graphify", name: "graphify", h1: /The whole project as one interactive graph/ },
  { path: "/app/overview", name: "overview", h1: /^Overview$/ },
  { path: "/app/target-a", name: "target-a", h1: /Target A — premium trade-up/ },
  { path: "/app/campaign-planner", name: "campaign-planner", h1: /Campaign planner/ },
  { path: "/app/target-b", name: "target-b", h1: /Target B — membership \(SYNTHETIC\)/ },
  { path: "/app/explainability", name: "explainability", h1: /Explainability/ },
  { path: "/app/scoring", name: "scoring", h1: /Scoring playground/ },
  { path: "/app/data-exploration", name: "data-exploration", h1: /Data exploration/ },
  { path: "/app/data-quality", name: "data-quality", h1: /Data quality and provenance/ },
  { path: "/app/system", name: "system", h1: /System health/ },
] as const;

export const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 375, 360, 320] as const;
