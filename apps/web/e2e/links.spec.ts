/**
 * §17.1 "Every link navigates correctly" (Loop 9 final audit): every internal link on every page, in
 * both builds, answers 200 after redirects, and every #fragment names an element on its page.
 * External links are listed in the report, not fetched.
 */
import { expect, test, type Page } from "@playwright/test";
import { PUBLIC_URL, ROUTES } from "./routes";

const SOURCES = [...ROUTES.map((r) => r.path), "/no-such-page"];

/** Every href on the page as an absolute URL, hidden menus and drawers included. */
async function hrefs(page: Page): Promise<string[]> {
  return page.$$eval("a[href]", (as) => as.map((a) => (a as HTMLAnchorElement).href));
}

for (const build of ["local", "public"] as const) {
  test(`every internal link on every ${build} page leads somewhere real`, async ({ page, request, baseURL }) => {
    test.setTimeout(180_000);
    const origin = new URL(build === "public" ? PUBLIC_URL : (baseURL ?? "")).origin;
    const targets = new Map<string, string>(); // path?query#hash -> the first page linking to it
    const external = new Set<string>();
    for (const path of SOURCES) {
      await page.goto(origin + path);
      for (const h of await hrefs(page)) {
        const u = new URL(h);
        if (u.origin !== origin) {
          if (/^https?:$/.test(u.protocol)) external.add(u.origin + u.pathname);
          continue;
        }
        const key = u.pathname + u.search + u.hash;
        if (!targets.has(key)) targets.set(key, path);
      }
    }
    const broken: string[] = [];
    for (const [key, from] of targets) {
      const u = new URL(key, origin);
      // a link to the page it sits on (the 404 page's own skip link) is judged by its #fragment alone
      if (u.pathname + u.search !== from) {
        const res = await request.get(origin + u.pathname + u.search);
        if (res.status() !== 200) {
          broken.push(`${from} -> ${key}: HTTP ${res.status()}`);
          continue;
        }
      }
      if (u.hash.length > 1) {
        await page.goto(origin + u.pathname + u.search);
        const id = decodeURIComponent(u.hash.slice(1));
        if (!(await page.evaluate((i) => document.getElementById(i) !== null, id))) broken.push(`${from} -> ${key}: no element #${id}`);
      }
    }
    test.info().annotations.push({ type: "external links (not fetched)", description: [...external].sort().join(" | ") });
    expect(targets.size, "internal links found").toBeGreaterThan(10);
    expect(broken).toEqual([]);
  });
}
