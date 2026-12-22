"use client";

import { useEffect, useState } from "react";
import { fmtPct } from "@/lib/format";

const SWEEP = 220; // degrees from 0 to 100%
const angle = (p: number) => -SWEEP / 2 + Math.min(1, Math.max(0, p)) * SWEEP;
const on = (deg: number, r: number): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  // rounded, so the server and the browser print the same digits
  return [Number((130 + r * Math.cos(a)).toFixed(2)), Number((122 + r * Math.sin(a)).toFixed(2))];
};
const arc = (from: number, to: number, r: number) => {
  const [[x1, y1], [x2, y2]] = [on(angle(from), r), on(angle(to), r)];
  return `M${x1} ${y1}A${r} ${r} 0 ${angle(to) - angle(from) > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};

/**
 * The score on a grocery scale. The needle swings to the probability and settles, as a scale does; the mark on
 * the rim is the average (the test-fold base rate). The number itself is printed beside it as text.
 */
export function ScoreDial({ probability, baseRate, tone }: { probability: number; baseRate: number | null; tone: "a" | "b" }) {
  // start at empty, then swing: the change is what the CSS transition animates
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(probability));
    return () => cancelAnimationFrame(id);
  }, [probability]);
  const color = tone === "a" ? "var(--target-a)" : "var(--target-b)";
  const mark = baseRate === null ? null : [on(angle(baseRate), 78), on(angle(baseRate), 104)] as const;
  return (
    <svg viewBox="0 0 260 196" aria-hidden className="mx-auto block w-full max-w-[19rem]">
      <circle cx="130" cy="122" r="118" fill="var(--foreground)" />
      <circle cx="130" cy="122" r="110" fill="var(--surface)" />
      <path d={arc(0, 1, 91)} fill="none" stroke="var(--surface-muted)" strokeWidth="22" />
      <path d={arc(0, Math.max(0.004, probability), 91)} fill="none" stroke={color} strokeWidth="22" strokeDasharray={tone === "b" ? "7 4" : undefined} className="dial-fill" />
      {Array.from({ length: 11 }, (_, i) => {
        const [[x1, y1], [x2, y2]] = [on(angle(i / 10), 104), on(angle(i / 10), i % 5 ? 98 : 92)];
        const [tx, ty] = on(angle(i / 10), 68);
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--foreground)" strokeWidth="2.5" />
            {i % 5 === 0 ? (
              <text x={tx} y={ty} dy="0.35em" textAnchor="middle" className="fill-foreground text-[13px] font-bold">
                {i * 10}%
              </text>
            ) : null}
          </g>
        );
      })}
      {mark ? <line x1={mark[0][0]} y1={mark[0][1]} x2={mark[1][0]} y2={mark[1][1]} stroke="var(--foreground)" strokeWidth="5" strokeLinecap="round" /> : null}
      <g className="dial-needle" style={{ transform: `rotate(${angle(shown).toFixed(2)}deg)` }}>
        <path d="M126 122L129 34Q130 31 131 34L134 122z" fill="var(--foreground)" />
        <circle cx="130" cy="122" r="13" fill="var(--accent-gold)" stroke="var(--foreground)" strokeWidth="4" />
      </g>
    </svg>
  );
}

export const baseRateNote = (baseRate: number, tone: "a" | "b") => `The thick mark is this model's ${tone === "b" ? "SYNTHETIC " : ""}test-fold base rate, ${fmtPct(baseRate)}.`;
