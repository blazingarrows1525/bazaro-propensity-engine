/** Small, dependency-free helpers for the EDA charts. */
export type Scale = (v: number) => number;
export const linear = ([d0, d1]: readonly [number, number], [r0, r1]: readonly [number, number]): Scale => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

/** Clean axis steps from 0 (or `from`) up to at least `to`. */
export function ticks(to: number, count = 4, from = 0): number[] {
  const rough = (to - from) / count || 1;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * size >= rough * 0.999) ?? 10) * size;
  const first = Math.floor(from / step) * step;
  const out: number[] = [];
  for (let v = first; v < to + step * 0.999; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
export const monthName = (m: number) => MONTHS[m - 1]!;
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** The inferred date of a source day (src/bazaro/eda_cube.py): day 1 is Wednesday 23 March. The year is unknown. */
export function dateOf(day: number) {
  let [month, date] = [2, 22 + day];
  while (date > LENGTHS[month]!) {
    date -= LENGTHS[month]!;
    month = (month + 1) % 12;
  }
  const weekday = WEEK[(day + 1) % 7]!;
  return { month: month + 1, date, weekday, text: `${weekday} ${date} ${MONTHS[month]}` };
}

const nf = (digits: number) => new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const [whole, tenth, cents] = [nf(0), nf(1), nf(2)];
export const count = (v: number) => whole.format(v);
export const pct = (v: number, digits = 0) => `${nf(digits).format(v * 100)}%`;
export const usd = (v: number) => (Math.abs(v) >= 100 ? `$${whole.format(v)}` : `$${cents.format(v)}`);
/** Whole dollars, with a true minus sign. */
export const money = (v: number) => `${Math.round(v) < 0 ? "−" : ""}${usd(Math.abs(Math.round(v)))}`.replace(/\.00$/, "");
/** Axis money: $80K, $1.5M. */
export const usdShort = (v: number) =>
  v >= 1e6 ? `$${v % 1e6 ? tenth.format(v / 1e6) : v / 1e6}M` : v >= 1e4 ? `$${whole.format(v / 1e3)}K` : `$${whole.format(v)}`;

/** Light to dark blue: more is darker. */
export const RAMP = ["#e8f0fe", "#c3d9fb", "#94bbf5", "#5f97ea", "#2f72dc", "#1a55bd", "#0f3a8a"] as const;
/** The same in plum, for simulated data. */
export const PLUMS = ["#fbeaf8", "#f0c6ea", "#dd97d3", "#c366b7", "#a83c9a", "#87247b", "#5e1656"] as const;
/** The colour at `t`, from 0 to 1. */
export function ramp(t: number, steps: readonly string[] = RAMP) {
  const x = Math.min(1, Math.max(0, t)) * (steps.length - 1);
  const i = Math.min(steps.length - 2, Math.floor(x));
  const mix = (k: number) => {
    const [a, b] = [parseInt(steps[i]!.slice(k, k + 2), 16), parseInt(steps[i + 1]!.slice(k, k + 2), 16)];
    return Math.round(a + (b - a) * (x - i));
  };
  return `rgb(${mix(1)} ${mix(3)} ${mix(5)})`;
}
const DARK = "#03040f";
/** Text for a cell at `t`: near-black or white, whichever stands out more. One of the two always reaches 4.5:1. */
export function onRamp(t: number, steps: readonly string[] = RAMP) {
  const [r, g, b] = ramp(t, steps).match(/\d+/g)!.map((v) => Number(v) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.182 ? DARK : "#ffffff";
}
