import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test, type Page } from "@playwright/test";

/**
 * Contact sheets of one set (VISUAL_SET, written to <set>/sheets/), or, with VISUAL_COMPARE too, one
 * side-by-side image per file name the two sets share (written to VISUAL_OUT), plus index.html and
 * unmatched.txt. Images are only placed side by side, never altered.
 */
const SET = process.env.VISUAL_SET ?? "";
const OTHER = process.env.VISUAL_COMPARE ?? "";
const OUT = process.env.VISUAL_OUT ?? "";
const IMAGE = /\.(png|jpe?g)$/i;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile()).sort() : []);
const STYLE = `<style>
  body { margin: 16px; font: 13px/1.4 system-ui, sans-serif; background: #fff; color: #111; }
  h1 { font-size: 16px; margin: 0 0 12px; }
  .row { display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-start; margin-bottom: 14px; }
  figure { margin: 0; }
  img { display: block; border: 1px solid #bbb; }
  figcaption { margin-top: 4px; color: #444; }
</style>`;

/** Render an HTML page made of local images and screenshot it whole. */
async function render(page: Page, html: string, file: string, width: number, jpeg = false) {
  const tmp = `${file}.html`;
  writeFileSync(tmp, `<!doctype html><meta charset="utf-8">${STYLE}${html}`);
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`file://${tmp}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: file, fullPage: true, ...(jpeg ? { type: "jpeg" as const, quality: 70 } : {}) });
  rmSync(tmp);
}

const figure = (dir: string, f: string, style: string) =>
  `<figure><img src="file://${join(dir, f)}" style="${style}"><figcaption>${esc(f)}</figcaption></figure>`;

if (!OTHER) {
  // contact sheets of one set
  const dir = SET;
  const SHEETS: { name: string; title: string; width: number; rows: () => string[][]; img: string }[] = [
    ...["landing", "methodology", "overview", "target-a", "campaign-planner", "target-b", "explainability", "scoring", "data-quality", "system", "not-found"].map((slug) => ({
      name: `page-${slug}`,
      title: `${slug}: local (top) and public (bottom) at 1440, 768 and 390`,
      width: 1300,
      img: "height: 420px",
      rows: () => ["local", "public"].map((b) => [1440, 768, 390].map((w) => `${slug}-${b}-${w}.png`)),
    })),
    { name: "landing-widths", title: "landing (local) at the ten baseline widths", width: 1700, img: "height: 360px", rows: () => [[1920, 1440, 1280, 1024, 768, 430, 390, 375, 360, 320].map((w) => `landing-local-${w}.png`)] },
    { name: "narrow-320", title: "every page at 320 px (local)", width: 1700, img: "height: 520px", rows: () => [files(dir).filter((f) => /-local-320\.png$/.test(f))] },
    { name: "text-200", title: "every page at 1280 px with 200% text (local)", width: 1760, img: "width: 410px", rows: () => [files(dir).filter((f) => /-text200\.png$/.test(f))] },
    { name: "hero", title: "the 3D hero", width: 1760, img: "width: 410px", rows: () => [files(dir).filter((f) => /^hero-.*\.png$/.test(f))] },
    { name: "architecture", title: "the architecture diagram", width: 1700, img: "max-width: 820px", rows: () => [files(dir).filter((f) => /^architecture-diagram-/.test(f))] },
    { name: "states", title: "interaction states", width: 1760, img: "max-width: 420px", rows: () => [files(dir).filter((f) => /^state-|-drawer-open|-menu-open/.test(f))] },
    { name: "focus", title: "focus stops with a missing or covered ring", width: 1760, img: "max-width: 340px", rows: () => [files(dir).filter((f) => /^focus-/.test(f))] },
  ];
  test.describe.configure({ mode: "parallel" });
  for (const sheet of SHEETS) {
    test(`sheet ${sheet.name}`, async ({ page }) => {
      const have = new Set(files(dir));
      const rows = sheet.rows().map((r) => r.filter((f) => have.has(f) && IMAGE.test(f))).filter((r) => r.length);
      test.skip(!rows.length, "nothing in this set for this sheet");
      mkdirSync(join(dir, "sheets"), { recursive: true });
      const body = `<h1>${esc(sheet.title)} · ${esc(basename(dir))}</h1>${rows.map((r) => `<div class="row">${r.map((f) => figure(dir, f, sheet.img)).join("")}</div>`).join("")}`;
      await render(page, body, join(dir, "sheets", `${sheet.name}.png`), sheet.width);
    });
  }
  test.afterAll(() => {
    const made = files(join(dir, "sheets")).filter((f) => f.endsWith(".png"));
    if (made.length) writeFileSync(join(dir, "sheets", "index.html"), `<!doctype html><meta charset="utf-8"><h1>Sheets · ${esc(basename(dir))}</h1><ul>${made.map((f) => `<li><a href="${f}">${f}</a></li>`).join("")}</ul>`);
  });
} else {
  // side-by-side pairs of two sets, by file name
  const a = files(SET);
  const b = files(OTHER);
  const shared = a.filter((f) => IMAGE.test(f) && b.includes(f));
  const SHARDS = 4;
  const output = (f: string) => f.replace(IMAGE, /-full\.jpe?g$/i.test(f) ? ".jpg" : ".png");
  test.describe.configure({ mode: "parallel" });
  for (let shard = 0; shard < SHARDS; shard++) {
    test(`pairs ${shard + 1} of ${SHARDS}`, async ({ page }) => {
      test.setTimeout(900_000);
      mkdirSync(OUT, { recursive: true });
      for (const f of shared.filter((_, i) => i % SHARDS === shard)) {
        const col = (dir: string) => `<figure style="width: 49%">${`<figcaption><b>${esc(basename(dir))}</b> · ${esc(f)}</figcaption>`}<img src="file://${join(dir, f)}" style="max-width: 100%"></figure>`;
        await render(page, `<div class="row" style="flex-wrap: nowrap">${col(SET)}${col(OTHER)}</div>`, join(OUT, output(f)), 1800, /\.jpe?g$/i.test(output(f)));
      }
    });
  }
  test("index and unmatched names", async () => {
    mkdirSync(OUT, { recursive: true });
    const only = (x: string[], y: string[], name: string) => x.filter((f) => !y.includes(f)).map((f) => `only in ${name}: ${f}`);
    writeFileSync(join(OUT, "unmatched.txt"), [...only(a, b, basename(SET)), ...only(b, a, basename(OTHER))].join("\n") + "\n");
    writeFileSync(
      join(OUT, "index.html"),
      `<!doctype html><meta charset="utf-8"><h1>${esc(basename(SET))} vs ${esc(basename(OTHER))}: ${shared.length} pairs</h1><ul>${shared.map((f) => `<li><a href="${output(f)}">${esc(f)}</a></li>`).join("")}</ul>`,
    );
  });
}
