import { PRODUCTS, type ProductId } from "./cast";
import type { Region } from "./soft-geometry";

/**
 * The label sheet: every pack design on one canvas, drawn in code. The designs follow the idea of
 * supermarket own-label packaging of the 1960s and 70s: flat colour, one geometric motif, one word.
 * They are original drawings; no real brand's pack is copied.
 */
export const PACK = {
  ink: "#161d4f",
  white: "#ffffff",
  paper: "#fff6e3",
  leaf: "#00694a",
  green: "#2fae66",
  tomato: "#ef4130",
  gold: "#ffb61e",
  butter: "#ffd95c",
  sky: "#8fc7ff",
  blue: "#1a5fd0",
  plum: "#98298a",
  pink: "#ff9dbb",
  salmon: "#ff8f70",
  orange: "#ff7a1a",
  crust: "#a8672f",
  crumb: "#ffe3ae",
  tan: "#cf9f63",
  foil: "#dfe5ee",
} as const;

const SHEET = 2048;
const COLS = 4;
const ROWS = 4;
const [TW, TH] = [SHEET / COLS, SHEET / ROWS];

/** Pixels kept clear round every tile, so neighbouring labels never bleed into each other when shrunk. */
const GUTTER = 6;

function region(col: number, row: number, part: [number, number, number, number] = [0, 0, 1, 1]): Region {
  const x = (f: number) => (col * TW + GUTTER + f * (TW - 2 * GUTTER)) / SHEET;
  const y = (f: number) => 1 - (row * TH + GUTTER + f * (TH - 2 * GUTTER)) / SHEET;
  return [x(part[0]), y(part[3]), x(part[2]), y(part[1])];
}

type Ctx = CanvasRenderingContext2D;
type Art = {
  size: [number, number];
  draw: (c: Ctx, w: number, h: number, word: (text: string, x: number, y: number, size: number, color: string, turn?: number) => void) => void;
  /** heights on the same tile: mid grey is flat, lighter stands out, darker is a hollow */ relief?: (c: Ctx, w: number, h: number) => void;
};
/** A round bump, or a round hollow, fading into the flat. */
const bump = (c: Ctx, x: number, y: number, r: number, up: number, edge = 0.55) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  const v = Math.round(128 + 127 * up);
  g.addColorStop(0, `rgb(${v},${v},${v})`);
  g.addColorStop(edge, `rgba(${v},${v},${v},0.85)`);
  g.addColorStop(1, `rgba(${v},${v},${v},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
};
const crease = (c: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, up: number) => {
  for (const [w, a] of [[width, 0.35], [width * 0.45, 0.7]] as const) {
    const v = Math.round(128 + 127 * up);
    c.strokeStyle = `rgba(${v},${v},${v},${a})`;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
};

const fill = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const disc = (c: Ctx, color: string, x: number, y: number, r: number, from = 0, to = Math.PI * 2) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, r, from, to);
  c.fill();
};

/** One front per product, in the units of its real face, so nothing is stretched. */
const FRONTS = {
  milk: {
    size: [115, 210],
    draw(c, w, h, word) {
      fill(c, PACK.white, 0, 0, w, h);
      fill(c, PACK.blue, 0, h * 0.62, w, h);
      for (let i = 0; i < 4; i++) disc(c, i % 2 ? PACK.blue : PACK.white, (i + 0.5) * (w / 4), h * 0.62, w / 8, i % 2 ? Math.PI : 0, i % 2 ? Math.PI * 2 : Math.PI);
      disc(c, PACK.sky, w * 0.5, h * 0.86, w * 0.26);
      disc(c, PACK.white, w * 0.5, h * 0.86, w * 0.13);
      fill(c, PACK.blue, 0, 0, w, h * 0.135); // the folded fin
      fill(c, PACK.sky, 0, h * 0.135, w, h * 0.18); // the roof, down to the fold
      word("bazaro", w / 2, h * 0.375, 13, PACK.ink);
      word("milk", w / 2, h * 0.535, 38, PACK.blue);
    },
    relief(c, w, h) {
      crease(c, 0, h * 0.135, w, h * 0.135, 5, -0.8);
      crease(c, 0, h * 0.315, w, h * 0.315, 5, -0.8);
      crease(c, 0, h * 0.02, w, h * 0.02, 3, 0.5);
    },
  },
  cheese: {
    size: [190, 100],
    draw(c, w, h, word) {
      fill(c, PACK.butter, 0, 0, w, h);
      for (const [x, y, r] of [[30, 26, 15], [70, 70, 19], [118, 30, 12], [150, 72, 14], [168, 22, 9], [22, 78, 8]] as const) {
        disc(c, "#e2a51d", x, y, r);
        disc(c, "#f0bd3c", x + r * 0.16, y + r * 0.2, r * 0.8);
      }
      void word;
    },
    relief(c) {
      for (const [x, y, r] of [[30, 26, 15], [70, 70, 19], [118, 30, 12], [150, 72, 14], [168, 22, 9], [22, 78, 8]] as const) bump(c, x, y, r * 1.12, -1, 0.72);
      for (let i = 0; i < 16; i++) bump(c, (i * 73.3) % 190, (i * 41.7) % 100, 1.6 + (i % 3), -0.7, 0.4);
    },
  },
  bread: {
    size: [190, 118],
    draw(c, w, h, word) {
      fill(c, PACK.crust, 0, 0, w, h);
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#b9713a");
      g.addColorStop(1, "#8d5128");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      fill(c, PACK.paper, w * 0.2, 0, w * 0.6, h);
      for (let i = 0; i < 6; i++) disc(c, i % 2 ? PACK.gold : PACK.tomato, w * 0.2 + (i + 0.5) * (w * 0.1), h, w * 0.05, Math.PI, Math.PI * 2);
      word("bread", w / 2, h * 0.6, 27, PACK.ink);
      word("bazaro", w / 2, h * 0.24, 11, PACK.ink);
    },
  },
  eggs: {
    size: [160, 160],
    draw(c, w, h, word) {
      fill(c, "#ffe2c4", 0, 0, w, h);
      c.strokeStyle = PACK.tomato;
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(w / 2, h * 0.52, 26, 0, Math.PI * 2);
      c.stroke();
      word("egg", w / 2, h * 0.56, 19, PACK.tomato);
    },
  },
  cream: {
    size: [200, 110],
    draw(c, w, h, word) {
      fill(c, PACK.pink, 0, 0, w, h);
      for (let i = 0; i < 8; i++) disc(c, PACK.white, (i + 0.5) * (w / 8), 0, w / 16);
      fill(c, PACK.tomato, 0, h * 0.84, w, h);
      word("cream", w / 2, h * 0.62, 34, PACK.ink);
    },
  },
  juice: {
    size: [170, 190],
    draw(c, w, h, word) {
      fill(c, PACK.orange, 0, 0, w, h);
      fill(c, PACK.paper, 0, h * 0.3, w, h * 0.5);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = PACK.orange;
        c.beginPath();
        c.moveTo(w / 2, h * 0.8);
        c.arc(w / 2, h * 0.8, w * 0.27, Math.PI + (i + 0.12) * (Math.PI / 9), Math.PI + (i + 0.88) * (Math.PI / 9));
        c.fill();
      }
      word("juice", w / 2, h * 0.49, 30, PACK.ink);
    },
  },
  potatoes: {
    size: [160, 160],
    draw(c, w, h, word) {
      fill(c, PACK.tan, 0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const [x, y] = [(i * 61.8) % w, (i * 37.7 + 13) % h];
        disc(c, i % 3 ? "#b98648" : "#e0b57d", x, y, 1.2 + (i % 4));
      }
      void word;
    },
  },
  "ice-cream": {
    size: [160, 160],
    draw(c, w, h, word) {
      fill(c, "#ffb3c9", 0, 0, w, h);
      // pieces of strawberry stirred through it
      for (let i = 0; i < 22; i++) disc(c, i % 3 ? "#ef7f9f" : "#e25c7d", (i * 61.8) % w, (i * 41.3) % h, 1.4 + (i % 4) * 0.9);
      void word;
    },
  },
  soda: {
    size: [180, 190],
    draw(c, w, h, word) {
      fill(c, PACK.tomato, 0, 0, w, h);
      c.lineWidth = 11;
      [PACK.white, PACK.gold, PACK.white].forEach((color, k) => {
        c.strokeStyle = color;
        c.beginPath();
        for (let x = 0; x <= w; x += 3) c.lineTo(x, h * 0.7 + k * 15 + Math.sin((x / w) * Math.PI * 4) * 9);
        c.stroke();
      });
      word("soda", w / 2, h * 0.46, 46, PACK.white);
      word("bazaro", w / 2, h * 0.2, 12, PACK.white);
    },
  },
  peas: {
    size: [150, 190],
    draw(c, w, h, word) {
      fill(c, PACK.leaf, 0, 0, w, h);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) disc(c, (x + y) % 3 ? PACK.green : "#8fe08a", (x + 0.5 + (y % 2) / 2) * (w / 6.5), h * 0.56 + y * 17, 9.6);
      fill(c, PACK.white, 0, h * 0.2, w, h * 0.27);
      word("peas", w / 2, h * 0.405, 40, PACK.leaf);
    },
    relief(c, w, h) {
      for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) bump(c, (x + 0.5 + (y % 2) / 2) * (w / 6.5), h * 0.56 + y * 17, 11.5, 0.95, 0.3);
    },
  },
  wrap: {
    size: [230, 58],
    draw(c, w, h, word) {
      fill(c, PACK.sky, 0, 0, w, h);
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      for (let i = -4; i < 20; i++) {
        c.fillStyle = PACK.blue;
        c.beginPath();
        c.moveTo(i * 24, h);
        c.lineTo(i * 24 + 12, h);
        c.lineTo(i * 24 + 12 + h, 0);
        c.lineTo(i * 24 + h, 0);
        c.fill();
      }
      c.restore();
      fill(c, PACK.white, w * 0.24, 0, w * 0.52, h);
      word("wrap", w / 2, h * 0.64, 34, PACK.ink);
    },
  },
  cereal: {
    size: [140, 200],
    draw(c, w, h, word) {
      fill(c, PACK.plum, 0, 0, w, h);
      [PACK.tomato, PACK.orange, PACK.gold, PACK.paper].forEach((color, k) => disc(c, color, w / 2, h, w * (0.62 - k * 0.14), Math.PI, Math.PI * 2));
      word("cereal", w / 2, h * 0.34, 35, PACK.white);
      word("bazaro", w / 2, h * 0.14, 12, PACK.gold);
    },
    relief(c, w, h) {
      crease(c, 0, h * 0.035, w, h * 0.035, 3, -0.6);
    },
  },
} satisfies Record<ProductId, Art>;

const place = (id: ProductId) => {
  const i = PRODUCTS.findIndex((p) => p.id === id);
  return [i % COLS, Math.floor(i / COLS)] as const;
};
export const front = (id: ProductId, part?: [number, number, number, number]) => region(...place(id), part);

// the last row holds plain colours and the waffle, for caps, lids, crusts and side panels
const SWATCHES = [PACK.ink, PACK.white, PACK.leaf, PACK.gold, PACK.foil, PACK.crust, PACK.crumb, PACK.blue, PACK.tomato, PACK.butter, PACK.plum, PACK.pink, PACK.sky, PACK.green, PACK.paper, PACK.orange] as const;
export function swatch(color: string): Region {
  const i = SWATCHES.indexOf(color as (typeof SWATCHES)[number]);
  if (i < 0) throw new Error(`no swatch for ${color}`);
  const [c, r] = [i % 4, Math.floor(i / 4)];
  return region(0, 3, [(c + 0.3) / 4, (r + 0.3) / 4, (c + 0.7) / 4, (r + 0.7) / 4]);
}
export const WAFFLE = region(1, 3);
/** The two cut faces of the loaf. */
export const CRUMB = region(2, 3);

// drawn twice: once over the whole tile, so the gutter holds the label's own colours, then in its place
const tileOn = (c: Ctx) => (col: number, row: number, [w, h]: readonly [number, number], draw: () => void) => {
  for (const inset of [0, GUTTER]) {
    c.save();
    c.beginPath();
    c.rect(col * TW + inset, row * TH + inset, TW - 2 * inset, TH - 2 * inset);
    c.clip();
    c.translate(col * TW + inset, row * TH + inset);
    c.scale((TW - 2 * inset) / w, (TH - 2 * inset) / h);
    draw();
    c.restore();
  }
};
const lattice = (draw: (x0: number, y0: number, x1: number, y1: number) => void) => {
  for (let i = -96; i <= 200; i += 16) {
    draw(i, 0, i + 100, 100);
    draw(i, 0, i - 100, 100);
  }
};
const PORES = Array.from({ length: 64 }, (_, i) => [12 + ((i * 23.7) % 76), 12 + ((i * 41.3) % 76), 1.1 + ((i * 7) % 5) * 0.62] as const);

/** The heights that go with the label sheet, tile for tile: folds, holes, peas under film, the waffle's grid. */
export function paintRelief(size: number = SHEET / 2): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  c.scale(size / SHEET, size / SHEET);
  fill(c, "rgb(128,128,128)", 0, 0, SHEET, SHEET);
  const tile = tileOn(c);
  for (const { id } of PRODUCTS) {
    const art: Art = FRONTS[id];
    if (art.relief) tile(...place(id), art.size, () => art.relief!(c, ...art.size));
  }
  tile(1, 3, [100, 100], () => {
    fill(c, "rgb(52,52,52)", 0, 0, 100, 100);
    lattice((...line) => crease(c, ...line, 7, 0.75));
  });
  tile(2, 3, [100, 100], () => PORES.forEach(([x, y, r]) => bump(c, x, y, r * 1.5, -0.42, 0.4)));
  return canvas;
}

/** Draws the sheet. `family` is the page's own font, so packs and headlines share one voice. */
export function paintLabels(family: string, size: number = SHEET): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  c.scale(size / SHEET, size / SHEET);
  fill(c, PACK.white, 0, 0, SHEET, SHEET);
  c.textAlign = "center";
  const word: Parameters<Art["draw"]>[3] = (text, x, y, px, color) => {
    if ("fontStretch" in c) c.fontStretch = "expanded";
    c.font = `800 ${px}px ${family}, sans-serif`;
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
  const tile = tileOn(c);
  for (const { id } of PRODUCTS) {
    const art: Art = FRONTS[id];
    tile(...place(id), art.size, () => art.draw(c, ...art.size, word));
  }
  tile(0, 3, [4, 4], () => SWATCHES.forEach((color, i) => fill(c, color, i % 4, Math.floor(i / 4), 1.02, 1.02)));
  tile(1, 3, [100, 100], () => {
    fill(c, "#e9a552", 0, 0, 100, 100);
    c.strokeStyle = "#f3bd74";
    c.lineWidth = 3.6;
    lattice((x0, y0, x1, y1) => {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    });
  });
  tile(2, 3, [100, 100], () => {
    fill(c, PACK.crust, 0, 0, 100, 100);
    c.fillStyle = PACK.crumb;
    c.beginPath();
    c.roundRect(9, 9, 82, 82, 26);
    c.fill();
    PORES.forEach(([x, y, r]) => disc(c, "#f7d9a3", x, y, r));
  });
  return canvas;
}
