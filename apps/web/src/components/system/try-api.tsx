"use client";

import { Check, Copy, Play } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";

// "bought the category's own brand five days ago": three made-up feature values. The ones left out are scored as missing
const RECORD = { records: [{ cc_premium_recency_days: 5, cc_premium_spend_share_365: 0.8, comm_premium_spend_share_365: 0.6 }], top_k: 3 };
const CALLS = {
  health: { label: "Is it up?", method: "GET", path: "/api/health", body: null },
  models: { label: "Which models?", method: "GET", path: "/api/models", body: null },
  score: { label: "Get a score", method: "POST", path: "/api/score/target_a", body: RECORD },
} as const;
type Call = keyof typeof CALLS;

const never = () => () => {};

/** The three addresses of the scoring API, each with a request to copy and a key that sends it. */
export function TryApi() {
  const [call, setCall] = useState<Call>("score");
  const [answer, setAnswer] = useState<{ call: Call; status: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(never, () => window.location.origin, () => "");
  const c = CALLS[call];
  const curl = c.body
    ? `curl -X POST ${origin}${c.path} -H "Content-Type: application/json" -d '${JSON.stringify(c.body)}'`
    : `curl ${origin}${c.path}`;

  const send = async () => {
    setBusy(true);
    const begun = performance.now();
    try {
      const r = await fetch(c.path, c.body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c.body), cache: "no-store" } : { cache: "no-store" });
      const text = JSON.stringify(await r.json(), null, 2);
      setAnswer({ call, status: `${r.status} ${r.ok ? "OK" : ""} in ${Math.round(performance.now() - begun)} ms`, text });
    } catch {
      setAnswer({ call, status: "No answer", text: "The web service did not answer. Check your connection and send it again." });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="panel space-y-5 p-5 sm:p-7">
      <Choice label="Request" value={call} onChange={(v) => setCall(v)} options={(Object.keys(CALLS) as Call[]).map((k) => ({ value: k, label: CALLS[k].label }))} />
      <div className="on-dark space-y-3 rounded-2xl bg-foreground p-4 text-white sm:p-5">
        <p className="font-bold">
          {c.method} {c.path}
        </p>
        <pre tabIndex={0} aria-label="Request as a curl command" className="overflow-x-auto whitespace-pre-wrap text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere]">
          <code className="bg-transparent! p-0! text-inherit!">{curl}</code>
        </pre>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => void send()} busy={busy}>
          {busy ? null : <Play aria-hidden className="size-4.5" />} {busy ? "Sending…" : "Send it"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            void navigator.clipboard?.writeText(curl).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            });
          }}
        >
          {copied ? <Check aria-hidden className="size-4.5" /> : <Copy aria-hidden className="size-4.5" />} {copied ? "Copied" : "Copy the command"}
        </Button>
      </div>
      <div role="status">
        {answer && answer.call === call ? (
          <div className="space-y-2">
            <p className="font-bold">{answer.status}</p>
            <pre tabIndex={0} aria-label="Answer" className="max-h-80 overflow-auto rounded-2xl bg-surface-sunken p-4 text-[0.9375rem] leading-relaxed sm:p-5">
              <code className="bg-transparent! p-0!">{answer.text}</code>
            </pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}
