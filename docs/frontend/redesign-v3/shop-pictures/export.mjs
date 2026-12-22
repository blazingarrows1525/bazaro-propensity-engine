/**
 * Writes what Blender needs to work/blend: where everything stands in every scene (from the same functions the live
 * scene uses), the products' meshes, and their labels. Needs the dev server with stage-lab-page.tsx in place:
 *   node export.mjs http://localhost:3000
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../../../../apps/web/package.json", import.meta.url))("@playwright/test");
const work = process.env.SHOP_WORK ? new URL(`file:///${process.env.SHOP_WORK.replaceAll("\\", "/")}/`) : new URL("work/", import.meta.url);
const blend = new URL("blend/", work);
mkdirSync(blend, { recursive: true });

// ------------------------------------------------------------------ the layouts
const f = await import(new URL("../../../../apps/web/src/components/stage/formations.ts", import.meta.url).href);
const casts = ["milk,cheese,bread", "eggs,potatoes,soda", "peas,wrap,soda", "juice,eggs,soda", "cream,ice-cream,peas", "soda,milk,bread", "juice,wrap,peas", "cheese,juice,eggs", "peas,cereal,potatoes", "cereal,juice,ice-cream"].map((c) => c.split(","));
const IDS = ["milk", "cheese", "bread", "eggs", "cream", "juice", "potatoes", "ice-cream", "soda", "peas", "wrap", "cereal"];
const scenes = {
  haul: ["haul", { w: 7.2, h: 8.36 }], "haul-phone": ["haul", { w: 8, h: 3.8, narrow: true }], bars: ["bars", { w: 7.98, h: 6.65 }], queue: ["queue", { w: 7.37, h: 5.9 }],
  layers: ["layers", { w: 6.28, h: 7.33 }], stands: ["stands", { w: 13.73, h: 4.16 }], belt: ["belt", { w: 14.4, h: 3.84 }], finale: ["finale", { w: 14.4, h: 3.2 }], "finale-phone": ["finale", { w: 3.9, h: 2.4, narrow: true }],
};
const out = {};
for (const [k, [name, slot]] of Object.entries(scenes)) {
  const scene = { values: null, time: 4.2 };
  out[k] = { name, slot, ...f.scenery(name, slot), homes: f.formation(name, slot, scene),
    ...(name === "bars" ? { bars: f.barLayout(slot, null) } : name === "queue" ? { bars: f.queueLayout(slot, null) } : name === "layers" ? { layers: f.layersLayout(slot, 1) } : name === "belt" ? { belt: f.beltLayout(slot) } : name === "stands" ? { stands: f.standLayout(slot) } : {}) };
}
for (const c of casts) out["trio-" + c.join("-")] = { name: "trio", slot: { w: 4, h: 2.5 }, ...f.scenery("trio", { w: 4, h: 2.5 }), homes: f.formation("trio", { w: 4, h: 2.5 }, { values: null, time: 0, cast: c.map((id) => IDS.indexOf(id)) }) };
writeFileSync(new URL("layout.json", blend), JSON.stringify(out, null, 1));

// ------------------------------------------------------------------ the models and the label sheet
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${process.argv[2] ?? "http://localhost:3000"}/stage-lab`);
await page.waitForSelector('body[data-export="done"]', { timeout: 60_000 });
const models = await page.evaluate(() => window.__export);
for (const k of ["labels", "relief"]) {
  writeFileSync(new URL(`${k}.png`, blend), Buffer.from(models[k].split(",")[1], "base64"));
  delete models[k];
}
writeFileSync(new URL("models.json", blend), JSON.stringify(models));
await browser.close();
