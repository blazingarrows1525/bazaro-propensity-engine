/**
 * Static version of the Signal Observatory (docs/frontend/visual-upgrade/3D_SCENE_STORYBOARD.md):
 * basket on a plinth, validation ring, Target A scale (blue, solid, 30 ticks) and Target B scale
 * (plum, dashed, 90 ticks) that never touch, and the gold cut-off. Five numbered markers match the
 * 3D stops; their words are in the visible stop list next to it. Decorative: aria-hidden.
 * Shown while the 3D view loads, on small screens, with reduced motion, Save-Data, no WebGL, or
 * after a context loss or error.
 */
import type { StopId } from "./observatory/stops";

const INK = "#14213d";
const A = "#2a6f97";
const B = "#7a4f8c";
const GOLD = "#c08a2a";
const CERAMIC = "#f2eee6";
const STONE = "#d9d3c7";
const SAND = "#e6dac4";
const CLAY = "#cbbca3";

const CX = 200;
const CY = 250;
const R = 150;
const DEG = Math.PI / 180;
const pt = (deg: number, r = R) => [CX + Math.cos(deg * DEG) * r, CY - Math.sin(deg * DEG) * r] as const;
const f = (n: number) => n.toFixed(1);

function ticks(from: number, to: number, n: number, r0: number, r1: number) {
  let d = "";
  for (let k = 0; k < n; k++) {
    const ang = from + ((k + 0.5) * (to - from)) / n;
    const [x0, y0] = pt(ang, r0);
    const [x1, y1] = pt(ang, r1);
    d += `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
  }
  return d;
}

const [aStartX, aStartY] = pt(180);
const [aEndX, aEndY] = pt(92);
const [bStartX, bStartY] = pt(88);
const [bEndX, bEndY] = pt(0);
const CUT_Y = CY - R * Math.sin(62 * DEG);

/** Illustrative marks, not data: spheres on Target A, rings on Target B. */
const MARKS_A = [172, 164, 157, 150, 141, 128, 112];
const MARKS_B = [8, 16, 23, 30, 39, 52, 68];

/** Marker positions match the 3D anchors: basket, ring, a signal path, the A scale, the cut-off. */
const MARKERS: [number, number][] = [
  [252, 232],
  [256, 172],
  [163, 146],
  [pt(150, R + 22)[0], pt(150, R + 22)[1]],
  [306, CUT_Y],
];

/** Crops of the same drawing for the chapter vignettes on phones and under reduced motion. */
export const VIGNETTE_BOX: Record<StopId, string> = {
  observe: "130 195 140 70",
  validate: "120 138 160 70",
  understand: "90 95 220 105",
  estimate: "30 80 340 150",
  decide: "80 70 240 100",
};

export function HeroFallback({ focus }: { focus?: StopId } = {}) {
  return (
    <svg viewBox={focus ? VIGNETTE_BOX[focus] : "0 0 400 320"} className="size-full" aria-hidden="true" focusable="false">
      {/* plinth and pedestals */}
      <ellipse cx={CX} cy={272} rx={128} ry={24} fill={STONE} />
      <ellipse cx={CX} cy={262} rx={118} ry={20} fill={CERAMIC} stroke={INK} strokeWidth="0.8" />
      <rect x={aStartX - 6} y={CY} width="12" height="28" rx="2" fill={STONE} />
      <rect x={bEndX - 6} y={CY} width="12" height="28" rx="2" fill={STONE} />

      {/* Target A scale: solid blue, 30 ticks; Target B scale: dashed plum, 90 ticks; a gap at the apex */}
      <path data-part="scale-a" d={`M${f(aStartX)} ${f(aStartY)} A${R} ${R} 0 0 1 ${f(aEndX)} ${f(aEndY)}`} fill="none" stroke={A} strokeWidth="4" strokeLinecap="round" />
      <path d={ticks(180, 92, 30, R + 4, R + 11)} fill="none" stroke={A} strokeWidth="1.2" />
      <path data-part="scale-b" d={`M${f(bStartX)} ${f(bStartY)} A${R} ${R} 0 0 1 ${f(bEndX)} ${f(bEndY)}`} fill="none" stroke={B} strokeWidth="4" strokeDasharray="7 5" />
      <path d={ticks(88, 0, 90, R + 4, R + 8)} fill="none" stroke={B} strokeWidth="0.6" />
      {MARKS_A.map((d) => (
        <circle key={`a${d}`} cx={pt(d)[0]} cy={pt(d)[1]} r="4.5" fill={A} />
      ))}
      {MARKS_B.map((d) => (
        <circle key={`b${d}`} cx={pt(d)[0]} cy={pt(d)[1]} r="4" fill="#ffffff" stroke={B} strokeWidth="2" />
      ))}

      {/* signal paths rising from the basket through the ring to each scale */}
      <g fill="none" stroke={INK} strokeWidth="0.8" opacity="0.4">
        <path d={`M185 215 C180 190 178 178 186 170 S ${f(pt(136)[0])} ${f(pt(136)[1] + 30)} ${f(pt(136)[0])} ${f(pt(136)[1])}`} />
        <path d={`M196 210 C194 190 192 180 196 168 S ${f(pt(118)[0])} ${f(pt(118)[1] + 26)} ${f(pt(118)[0])} ${f(pt(118)[1])}`} />
        <path d={`M210 212 C212 190 210 180 206 168 S ${f(pt(64)[0])} ${f(pt(64)[1] + 26)} ${f(pt(64)[0])} ${f(pt(64)[1])}`} />
        <path d={`M222 220 C226 192 224 180 216 170 S ${f(pt(44)[0])} ${f(pt(44)[1] + 30)} ${f(pt(44)[0])} ${f(pt(44)[1])}`} />
      </g>

      {/* validation ring */}
      <ellipse cx={CX} cy={172} rx={50} ry={10} fill="none" stroke={INK} strokeWidth="2" />

      {/* basket with products */}
      <rect x="176" y="208" width="14" height="44" rx="5" fill={CERAMIC} stroke={INK} strokeWidth="0.6" />
      <rect x="194" y="218" width="18" height="34" rx="2" fill={SAND} stroke={INK} strokeWidth="0.6" />
      <rect x="214" y="232" width="14" height="20" rx="2" fill={STONE} stroke={INK} strokeWidth="0.6" />
      <rect x="203" y="240" width="16" height="12" rx="2" fill={CLAY} stroke={INK} strokeWidth="0.6" />
      <g fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round">
        <path d="M160 222 L240 222 L230 258 L170 258 Z" />
        <path d="M165 240 L235 240" strokeWidth="1.2" />
        <path d="M180 222 L183 258 M200 222 L200 258 M220 222 L217 258" strokeWidth="1" />
      </g>

      {/* the cut-off: the only gold */}
      <line data-part="cut-off" x1={100} y1={CUT_Y} x2={300} y2={CUT_Y} stroke={GOLD} strokeWidth="3" strokeLinecap="round" />

      {/* numbered stops (the words are in the stop list beside the picture) */}
      {(focus ? [] : MARKERS).map(([x, y], i) => (
        <g key={i} data-marker>
          <circle cx={x} cy={y} r="11" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="600" fill={INK} style={{ fontFamily: "var(--font-display)" }}>
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
