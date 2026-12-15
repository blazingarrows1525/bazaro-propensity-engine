/**
 * The instrument as a drawing (docs/frontend/experience-upgrade/ART_DIRECTION_V2.md): base, basket and
 * products, glass ring, signal paths, Target A scale (blue, solid, 30 ticks), Target B scale (plum,
 * dashed, 90 ticks) that never touch, and the gold cut-off. Whole or taken apart, or one part for a
 * chapter. Decorative (aria-hidden): its words are in the visible stop list next to it. Shown while the
 * 3D view loads, on small screens, with reduced motion, Save-Data, no WebGL, or after a context loss.
 */
import { useId } from "react";
import type { StopId } from "./observatory/stops";

const INK = "#14213d";
const A = "#2a6f97";
const B = "#7a4f8c";
const GOLD = "#c08a2a";

const f = (n: number) => n.toFixed(1);
const QUARTER = Math.PI / 2;
const SCALE_X = 190;
const SCALE_Y = 282;

type Side = -1 | 1;
const foot = (open: number) => -18 - 18 * open;
/** A point on one scale: t from 0 (foot, low) to a quarter turn (top, high), `out` beyond its centre line. */
const onScale = (side: Side, t: number, open: number, out = 0) =>
  [side * (14 + 46 * open + (SCALE_X + out) * Math.cos(t)), foot(open) - (SCALE_Y + out) * Math.sin(t)] as const;

function ticks(side: Side, n: number, open: number, short: number, long: number) {
  let d = "";
  for (let k = 0; k < n; k++) {
    const t = ((k + 0.5) / n) * QUARTER;
    const [x0, y0] = onScale(side, t, open, 10);
    const [x1, y1] = onScale(side, t, open, 10 + (k % 5 === 2 ? long : short));
    d += `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
  }
  return d;
}

const scalePath = (side: Side, open: number) => {
  const [x0, y0] = onScale(side, 0, open);
  const [x1, y1] = onScale(side, QUARTER, open);
  return `M${f(x0)} ${f(y0)} A${SCALE_X} ${SCALE_Y} 0 0 ${side === -1 ? 1 : 0} ${f(x1)} ${f(y1)}`;
};

/** Where each path leaves the basket and lands on its scale. Illustrative, not data. */
const PATHS: readonly (readonly [number, Side, number])[] = [
  [-38, -1, 0.35],
  [-14, -1, 0.72],
  [-5, -1, 1.12],
  [5, 1, 1.12],
  [14, 1, 0.72],
  [38, 1, 0.35],
];

const ringY = (open: number) => -168 - 52 * open;
const cutY = (open: number) => -262 - 102 * open;

/** Numbered markers on the five parts. */
const markers = (open: number): readonly (readonly [number, number])[] => [
  [112, -62],
  [104, ringY(open)],
  [-62, ringY(open) - 56],
  [onScale(-1, 0.52, open, 26)[0], onScale(-1, 0.52, open, 26)[1]],
  [206, cutY(open)],
];

const WHOLE = "-290 -325 580 415";
const APART = "-330 -410 660 500";
/** One part, drawn for the width of a phone, with its neighbours faint behind it. */
export const VIGNETTE_BOX: Record<StopId, string> = {
  observe: "-215 -145 430 235",
  validate: "-215 -262 430 190",
  understand: "-235 -318 470 262",
  estimate: "-250 -322 500 350",
  decide: "-250 -322 520 212",
};
const IN_FOCUS: Record<StopId, readonly string[]> = {
  observe: ["base", "basket"],
  validate: ["ring"],
  understand: ["paths", "ring"],
  estimate: ["scales", "base"],
  decide: ["cut", "scales"],
};

export function HeroFallback({ focus, open: isOpen = false }: { focus?: StopId; open?: boolean } = {}) {
  const open = isOpen && !focus ? 1 : 0;
  const id = useId().replace(/[^\w-]/g, "");
  const ry = ringY(open);
  const cy = cutY(open);
  const part = (name: string) => ({ "data-part-group": name, opacity: !focus || IN_FOCUS[focus].includes(name) ? 1 : 0.22 });
  const [footA, footB] = [onScale(-1, 0, open), onScale(1, 0, open)];
  return (
    <svg
      viewBox={focus ? VIGNETTE_BOX[focus] : open ? APART : WHOLE}
      preserveAspectRatio={focus ? "xMinYMid meet" : "xMidYMid meet"}
      className="size-full"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}s`}>
          <stop offset="0" stopColor={INK} stopOpacity=".32" />
          <stop offset="1" stopColor={INK} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}c`}>
          <stop offset="0" stopColor="#e9dfcd" />
          <stop offset=".45" stopColor="#fbf7ef" />
          <stop offset="1" stopColor="#e4d8c3" />
        </linearGradient>
        <linearGradient id={`${id}d`}>
          <stop offset="0" stopColor="#cdbfa5" />
          <stop offset=".45" stopColor="#f1e8d8" />
          <stop offset="1" stopColor="#c6b799" />
        </linearGradient>
      </defs>

      <g {...part("base")}>
        <ellipse cy="44" rx="250" ry="38" fill={`url(#${id}s)`} />
        <path d="M-205 0v26a205 46 0 0 0 410 0v-26z" fill={`url(#${id}d)`} />
        <ellipse rx="205" ry="46" fill="#efe6d6" />
        <path d="M-172 -14v12a172 37 0 0 0 344 0v-12z" fill="#e2d5bf" />
        <ellipse cy="-14" rx="172" ry="37" fill={`url(#${id}c)`} />
        <ellipse cy="-14" rx="150" ry="31" fill="none" stroke={INK} strokeWidth="1.6" opacity=".7" />
        <ellipse cy="-12" rx="76" ry="16" fill={INK} opacity=".16" />
      </g>

      {/* Target A: solid blue, 30 ticks. Target B: dashed plum, 90 ticks. They never touch. */}
      <g {...part("scales")}>
        {[footA, footB].map(([x, y], i) => (
          <path key={i} d={`M${f(x - 15)} ${f(y + 6)}h30l5 34h-40z`} fill={`url(#${id}d)`} />
        ))}
        <path data-part="scale-a" d={scalePath(-1, open)} fill="none" stroke={A} strokeWidth="15" />
        <path d={ticks(-1, 30, open, 10, 16)} fill="none" stroke={A} strokeWidth="1.8" />
        <path data-part="scale-b" d={scalePath(1, open)} fill="none" stroke={B} strokeWidth="15" strokeDasharray="17 8" />
        <path d={ticks(1, 90, open, 8, 13)} fill="none" stroke={B} strokeWidth="1" />
      </g>

      <g {...part("paths")} fill="none">
        {PATHS.map(([x, side, t], i) => {
          const [ex, ey] = onScale(side, t, open);
          return (
            <g key={x}>
              <path d={`M${x} -70C${f(x * 0.4)} -120 ${f(x * 0.5)} ${ry + 30} ${f(x * 1.1)} ${ry}`} stroke={INK} strokeWidth="2.2" opacity=".75" />
              <path d={`M${f(x * 1.1)} ${ry}C${f(x * 1.3)} ${ry - 50} ${f(ex * 0.55)} ${f(ey + 6)} ${f(ex)} ${f(ey)}`} stroke={side === -1 ? A : B} strokeWidth="2.4" />
              <circle cx={f(x * 0.9)} cy={ry + [58, 40, 72, 46, 64, 36][i]!} r="4.5" fill={INK} />
            </g>
          );
        })}
      </g>

      {/* illustrative marks: spheres on Target A, rings on Target B */}
      <g {...part("scales")}>
        {[0.35, 0.72, 1.12].map((t) => (
          <circle key={`a${t}`} cx={f(onScale(-1, t, open)[0])} cy={f(onScale(-1, t, open)[1])} r="11" fill="#3f86ae" stroke={A} strokeWidth="2" />
        ))}
        {[0.35, 0.72, 1.12].map((t) => (
          <circle key={`b${t}`} cx={f(onScale(1, t, open)[0])} cy={f(onScale(1, t, open)[1])} r="10" fill="#ffffff" stroke={B} strokeWidth="5" />
        ))}
      </g>

      <g {...part("ring")} fill="none">
        <ellipse cy={ry} rx="86" ry="21" stroke="#bcd3df" strokeOpacity=".75" strokeWidth="17" />
        <ellipse cy={ry - 6} rx="93" ry="23" stroke="#ffffff" strokeWidth="2.4" />
        <ellipse cy={ry + 7} rx="80" ry="18" stroke={INK} strokeWidth="1.8" />
      </g>

      <g {...part("basket")}>
        <path d="M-46 -30v-64q0 -10 8 -16v-22h18v22q8 6 8 16v64z" fill={`url(#${id}c)`} stroke="#d9cdb6" />
        <rect x="-4" y="-104" width="44" height="76" rx="7" fill="#ecdcbd" />
        <path d="M-16 -26v-34q17 -9 34 0v34z" fill="#c9b591" />
        <ellipse cx="1" cy="-61" rx="17" ry="5" fill={INK} />
        <g fill="none" stroke={INK}>
          <path
            strokeWidth="3.4"
            d={Array.from({ length: 16 }, (_, i) => {
              const t = (i / 16) * Math.PI * 2;
              return `M${f(60 * Math.cos(t))} ${f(-18 + 12 * Math.sin(t))}L${f(92 * Math.cos(t))} ${f(-88 + 21 * Math.sin(t))}`;
            }).join("")}
          />
          <ellipse cy="-88" rx="92" ry="21" strokeWidth="7" />
          <ellipse cy="-64" rx="81" ry="18" strokeWidth="3" />
          <ellipse cy="-40" rx="70" ry="15" strokeWidth="3" />
          <ellipse cy="-18" rx="60" ry="12" strokeWidth="5" />
        </g>
      </g>

      {/* the cut-off: the only gold */}
      <g {...part("cut")}>
        <path data-part="cut-off" d={`M-232 ${cy + 18}H196L250 ${cy - 16}H-168z`} fill={GOLD} fillOpacity=".26" stroke={GOLD} strokeWidth="2" />
        <path d={`M-232 ${cy + 18}h428v7h-428z`} fill="#a87620" />
      </g>

      {/* numbered parts (the words are in the stop list beside the picture) */}
      {(focus ? [] : markers(open)).map(([x, y], i) => (
        <g key={i} data-marker>
          <circle cx={f(x)} cy={f(y)} r="15" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
          <text x={f(x)} y={f(y)} textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="600" fill={INK} style={{ fontFamily: "var(--font-display)" }}>
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
