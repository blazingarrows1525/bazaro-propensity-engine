"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ScoreDial } from "@/components/scoring/dial";
import { fmtPct } from "@/lib/format";
import type { BffResult, ScoreResponse } from "@/lib/schemas/api";
import { plainFact } from "@/lib/plain-facts";
import { cn } from "@/lib/utils";

type Inputs = Record<string, number | null>;

/** What each example shopper did in the category of the offer. Everything else about them is the middle value of the data. */
export const SHOPPERS: readonly { key: string; name: string; story: string; inputs: Inputs }[] = [
  {
    key: "fan",
    name: "The fan",
    story: "buys our brand every week",
    inputs: {
      cc_has_history: 1, cc_recency_days: 4, cc_premium_recency_days: 4, cc_lines_ever: 60, cc_premium_lines_ever: 45, cc_n_lines_90: 12, cc_n_baskets_90: 12, cc_spend_90: 30, cc_premium_spend_90: 24,
      cc_n_lines_365: 45, cc_n_baskets_365: 42, cc_spend_365: 110, cc_premium_spend_365: 88, cc_premium_spend_share_90: 0.8, cc_premium_spend_share_365: 0.8, cc_premium_line_share_ever: 0.75, cc_share_of_wallet_365: 0.046,
    },
  },
  {
    key: "sometimes",
    name: "The sometimes shopper",
    story: "last bought our brand 45 days ago",
    inputs: {
      cc_has_history: 1, cc_recency_days: 20, cc_premium_recency_days: 45, cc_lines_ever: 8, cc_premium_lines_ever: 3, cc_n_lines_90: 2, cc_n_baskets_90: 2, cc_spend_90: 5, cc_premium_spend_90: 2.5,
      cc_n_lines_365: 7, cc_n_baskets_365: 7, cc_spend_365: 17.5, cc_premium_spend_365: 6, cc_premium_spend_share_90: 0.5, cc_premium_spend_share_365: 0.34, cc_premium_line_share_ever: 0.375, cc_share_of_wallet_365: 0.0074,
    },
  },
  {
    key: "new",
    name: "The new one",
    story: "never bought this kind of product",
    inputs: {
      cc_has_history: 0, cc_recency_days: null, cc_premium_recency_days: null, cc_lines_ever: 0, cc_premium_lines_ever: 0, cc_n_lines_90: 0, cc_n_baskets_90: 0, cc_spend_90: 0, cc_premium_spend_90: 0,
      cc_n_lines_365: 0, cc_n_baskets_365: 0, cc_spend_365: 0, cc_premium_spend_365: 0, cc_premium_spend_share_90: null, cc_premium_spend_share_365: null, cc_premium_line_share_ever: null, cc_share_of_wallet_365: 0,
    },
  },
];

type Answer = { chance: number; why: { text: string; up: boolean }[] };
async function ask(record: Inputs, signal: AbortSignal): Promise<Answer | null> {
  try {
    const r = await fetch("/api/score/target_a", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ records: [record], top_k: 3 }), cache: "no-store", signal });
    const answer = (await r.json()) as BffResult<ScoreResponse>;
    const r0 = answer.ok ? answer.data.results[0] : undefined;
    return r0 ? { chance: r0.probability, why: r0.reasons.map((x) => ({ text: plainFact(x.feature), up: x.direction === "raises" })) } : null;
  } catch {
    return null;
  }
}

/** One press, one live answer: the model's chance for an example shopper. */
export function TryIt({ typical, average }: { typical: Inputs; /** the share of offers that end in a purchase */ average: number }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | "wait" | "failed" | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  const choose = async (s: (typeof SHOPPERS)[number]) => {
    pending.current?.abort(); // a late answer never appears under another shopper
    const mine = (pending.current = new AbortController());
    setChosen(s.key);
    setAnswer("wait");
    const p = await ask({ ...typical, ...s.inputs }, mine.signal);
    if (!mine.signal.aborted) setAnswer(p ?? "failed");
  };
  const known = answer !== null && typeof answer === "object" ? answer : null;
  return (
    <section id="try" aria-labelledby="try-title" className="panel space-y-6 p-5 sm:p-7">
      <div className="space-y-2">
        <h2 id="try-title" className="text-[1.6rem] font-extrabold leading-[1.1] tracking-[-0.022em] sm:text-[2rem]">Try it: choose a shopper</h2>
        <p className="text-muted-foreground sm:text-lg">Three example shoppers, not real people. The model answers live and says why.</p>
      </div>
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <ul className="space-y-4">
          {SHOPPERS.map((s) => (
            <li key={s.key}>
              <button type="button" aria-pressed={chosen === s.key} onClick={() => void choose(s)} className="key key-plain min-h-16 w-full justify-start! px-5 py-2.5 text-left! text-lg">
                <span><strong className="font-extrabold">{s.name}</strong> <span className="font-medium">{s.story}</span></span>
              </button>
            </li>
          ))}
        </ul>
        <div role="status" className={cn("text-center", answer === "wait" && "opacity-60")}>
          <ScoreDial probability={known?.chance ?? 0} baseRate={average} tone="a" />
          {known ? (
            <>
              <p className="mt-2 text-lg"><strong data-score className="block text-[2.6rem] font-extrabold leading-none tracking-[-0.03em]">{fmtPct(known.chance, known.chance < 0.01 ? 1 : 0)}</strong> chance to buy. The average is {fmtPct(average, 0)}.</p>
              <p className="mt-4 text-left font-bold">Why? These facts count most:</p>
              <ul data-why className="mt-1.5 space-y-1.5 text-left">
                {known.why.map((w) => (
                  <li key={w.text} className="flex items-start gap-2 leading-snug">
                    {w.up ? <ArrowUp aria-label="Raises the chance:" className="mt-0.5 size-4.5 shrink-0 text-success" /> : <ArrowDown aria-label="Lowers the chance:" className="mt-0.5 size-4.5 shrink-0 text-danger" />}
                    {w.text}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-lg">{answer === "wait" ? "One moment…" : answer === "failed" ? "The model does not answer right now. Please try again." : "Choose a shopper to see the chance."}</p>
          )}
        </div>
      </div>
    </section>
  );
}
