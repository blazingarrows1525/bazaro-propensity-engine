"use client";

import { ChevronDown, Eraser, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ContributionBars } from "@/components/charts/contribution-bars";
import { ErrorState, NotConfiguredState, Skeleton, UnreachableState } from "@/components/feedback/states";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { Button } from "@/components/ui/button";
import { fmtDecimal, fmtPct, fmtProbability } from "@/lib/format";
import type { BffError, BffResult, ModelView, ScoreResponse, Target } from "@/lib/schemas/api";
import type { FeatureRow } from "@/lib/schemas/export";
import { cn } from "@/lib/utils";
import { buildRecord, FAMILY_LABEL, groupFeatures, initialInputs, notANumber, outsideRange, type Inputs } from "./form-logic";

/** One answer: what was asked, when, whether the inputs changed since, and its number (each answer is a new one). */
type Answer = { target: Target; res: BffResult<ScoreResponse>; at: string; stale: boolean; seq: number };

type Props = {
  featureMeta: Record<Target, FeatureRow[]>;
  demo: Record<Target, Record<string, number | null>>;
  demoLabel: string;
};

const TARGET_TEXT: Record<Target, { title: string; kind: "real" | "synthetic"; note: string }> = {
  target_a: {
    title: "Target A — premium trade-up",
    kind: "real",
    note: "REAL-data model. A score is a propensity to buy private label in the promoted category within 30 days of exposure, not the effect of a coupon.",
  },
  target_b: {
    title: "Target B — membership",
    kind: "synthetic",
    note: "SYNTHETIC-label model. Its scores describe a simulated membership programme and are not predictions of real signups.",
  },
};

const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;
const OFFLINE_TEXT = "This browser is offline. Nothing was sent, and no score is shown.";
const noAnswer = (): BffError =>
  offline() ? { ok: false, code: "offline", message: OFFLINE_TEXT } : { ok: false, code: "unreachable", message: "The web service did not answer." };

async function fetchModels(): Promise<BffResult<ModelView[]>> {
  if (offline()) return { ok: false, code: "offline", message: OFFLINE_TEXT };
  try {
    const r = await fetch("/api/models", { cache: "no-store" });
    return (await r.json()) as BffResult<ModelView[]>;
  } catch {
    return noAnswer();
  }
}

export function ScoringPlayground({ featureMeta, demo, demoLabel }: Props) {
  const uid = useId();
  const [target, setTarget] = useState<Target>("target_a");
  const [models, setModels] = useState<BffResult<ModelView[]> | null>(null);
  const [inputs, setInputs] = useState<Record<Target, Inputs>>({
    target_a: initialInputs(demo.target_a),
    target_b: initialInputs(demo.target_b),
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Answer | null>(null);
  const seq = useRef(0);
  // The scoring request in flight, if any. Switching model, resetting or leaving the page aborts it,
  // so a late answer can never appear under a different model's form.
  const pending = useRef<AbortController | null>(null);
  const cancelPending = () => {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
  };
  useEffect(() => () => pending.current?.abort(), []);
  // a failed check moves focus to its summary: the button can be a long way from the top of the form
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errors.length) summary.current?.focus();
  }, [errors]);
  // Bring a new answer into view when it lands low on the screen. Only the page scrolls: beside the form
  // the panel has its own scroll, and moving that would hide the Score button.
  const panel = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const answeredAt = result?.seq;
  useEffect(() => {
    if (!answeredAt || !panel.current || !answer.current) return;
    const beside = getComputedStyle(panel.current).position === "sticky";
    if (beside) panel.current.scrollTop = 0;
    const { top } = answer.current.getBoundingClientRect();
    const { bottom } = (answer.current.querySelector("[data-score]") ?? answer.current).getBoundingClientRect();
    // in view already: leave the page still, so a second press lands on the same button
    if (top >= 64 && bottom <= window.innerHeight) return;
    const from = beside ? panel.current.getBoundingClientRect().top : top;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: from - (beside ? 80 : 112), behavior: still ? "instant" : "smooth" });
  }, [answeredAt]);

  const loadModels = useCallback(async () => {
    setModels(null);
    setModels(await fetchModels());
  }, []);
  useEffect(() => {
    let active = true;
    void fetchModels().then((m) => active && setModels(m));
    return () => {
      active = false;
    };
  }, []);

  const model = models?.ok ? models.data.find((m) => m.target === target) : undefined;
  const meta = useMemo(() => Object.fromEntries(featureMeta[target].map((f) => [f.feature, f])), [featureMeta, target]);
  const groups = useMemo(() => (model ? groupFeatures(model.features) : []), [model]);
  const values = inputs[target];

  const update = (feature: string, raw: string | null) => {
    setInputs((s) => ({ ...s, [target]: { ...s[target], [feature]: raw } }));
    setResult((r) => (r ? { ...r, stale: true } : r));
  };
  const reset = () => {
    cancelPending();
    setInputs((s) => ({ ...s, [target]: initialInputs(demo[target]) }));
    setErrors([]);
    setResult(null);
  };
  const switchTarget = (t: Target) => {
    cancelPending();
    setTarget(t);
    setErrors([]);
    setResult(null);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!model) return;
    const { record, errors } = buildRecord(model.features, model.categorical_features, values);
    // a number field holding something like "--5" reports an empty value; only the browser knows it is not empty
    const unreadable = [...e.currentTarget.querySelectorAll<HTMLInputElement>("input[data-feature]")].filter((i) => i.validity.badInput);
    const errs = [...errors, ...unreadable.map((i) => notANumber(i.dataset.feature!))];
    setErrors(errs);
    if (errs.length) return;
    cancelPending();
    const ctrl = new AbortController();
    pending.current = ctrl;
    setBusy(true);
    const show = (res: BffResult<ScoreResponse>) => setResult({ target, res, at: new Date().toLocaleTimeString("en-GB"), stale: false, seq: ++seq.current });
    try {
      if (offline()) {
        show({ ok: false, code: "offline", message: OFFLINE_TEXT });
        return;
      }
      const r = await fetch(`/api/score/${target}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records: [record], top_k: 8 }),
        cache: "no-store",
        signal: ctrl.signal,
      });
      const res = (await r.json()) as BffResult<ScoreResponse>;
      if (!ctrl.signal.aborted) show(res);
    } catch {
      if (!ctrl.signal.aborted) show(noAnswer());
    } finally {
      if (pending.current === ctrl) {
        pending.current = null;
        setBusy(false);
      }
    }
  };

  const info = TARGET_TEXT[target];

  return (
    <div className="space-y-6">
      <fieldset className="min-w-0 space-y-3">
        <legend className="mb-2 text-sm font-medium">Model</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TARGET_TEXT) as Target[]).map((t) => (
            <label
              key={t}
              className={cn(
                "inline-flex min-h-11 max-w-full cursor-pointer flex-wrap items-center gap-x-2 rounded-control border px-3 py-1 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground",
                target === t ? "border-foreground bg-foreground text-background" : "border-border-control bg-surface",
              )}
            >
              <input type="radio" name={`${uid}-target`} value={t} checked={target === t} onChange={() => switchTarget(t)} className="sr-only" />
              {TARGET_TEXT[t].title}
              <span className={cn("rounded-control px-1 text-[0.65rem] font-semibold tracking-wide", target === t ? "bg-background/15" : t === "target_b" ? "bg-target-b-tint text-target-b-deep" : "bg-target-a-tint text-target-a")}>
                {TARGET_TEXT[t].kind === "real" ? "REAL" : "SYNTHETIC"}
              </span>
            </label>
          ))}
        </div>
        <div aria-live="polite">
          {target === "target_b" ? <SyntheticBanner compact>{info.note}</SyntheticBanner> : <Caveat title="propensity, not uplift">{info.note}</Caveat>}
        </div>
      </fieldset>

      {models === null ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading model metadata">
          <Skeleton className="h-6 w-72" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : !models.ok ? (
        models.code === "not_configured" ? (
          <NotConfiguredState />
        ) : (
          <UnreachableState>
            <p className="font-semibold">Model metadata is not available</p>
            <p>{models.message}</p>
            <Button className="mt-2" variant="secondary" size="sm" onClick={() => void loadModels()}>Try again</Button>
          </UnreachableState>
        )
      ) : !model ? (
        <ErrorState title={`${info.title} is not loaded in the API`}>
          The API answered, but this model is not loaded (see System health). No score can be produced, and none is shown.
        </ErrorState>
      ) : (
        // the form and its answer side by side where there is room; the answer stays in view while fields change
        <div className="@container">
        <div className="grid items-start gap-x-10 gap-y-6 @min-[56rem]:grid-cols-[minmax(0,1fr)_23rem] @min-[68rem]:grid-cols-[minmax(0,1fr)_26rem]">
        <form id={`${uid}-form`} onSubmit={submit} noValidate className="@container min-w-0 space-y-5" aria-describedby={`${uid}-about`}>
          <div id={`${uid}-about`} className="border-l-2 border-border-control bg-surface-sunken px-4 py-3 text-sm">
            <p className="font-semibold">{demoLabel}</p>
            <p className="mt-1 text-muted-foreground">
              This scores a <strong>feature vector</strong>, not a customer: the API has no customer lookup. Fields start at the median of each
              feature over all Target A observations; categorical fields start unset. Cleared fields are sent as missing, and the API lists them.
              Model v{model.version ?? "—"} ({model.version_status}) · {model.features.length} features.
            </p>
          </div>
          {/* with the fields it resets, and away from Score: a quick second press must never clear the answer */}
          <Button type="button" variant="secondary" size="sm" onClick={reset}>
            <RotateCcw aria-hidden className="size-4" /> Reset to demo vector
          </Button>

          {errors.length ? (
            <div ref={summary} tabIndex={-1} role="alert" className="scroll-mt-24 rounded-card border border-danger/40 bg-danger-tint px-4 py-3 text-sm">
              <p className="font-semibold text-danger">Fix {errors.length} field{errors.length > 1 ? "s" : ""} before scoring</p>
              <ul className="mt-1 list-disc pl-5">
                {errors.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </div>
          ) : null}

          <div className="space-y-3">
            {groups.map(([family, feats], gi) => (
              <details key={family} open={gi === 0} className="group rounded-card border border-border-subtle bg-surface">
                {/* a flex summary drops the native triangle, so the chevron is the disclosure cue (V-16) */}
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-2 font-medium">
                  <span>{FAMILY_LABEL[family] ?? family} <span className="font-normal text-muted-foreground">({feats.length})</span></span>
                  <span className="flex shrink-0 items-center gap-3 text-xs font-normal text-muted-foreground">
                    <Completeness filled={feats.filter((f) => values[f] !== null && values[f] !== undefined && values[f] !== "").length} of={feats.length} />
                    <ChevronDown aria-hidden className="size-4 transition-transform duration-[var(--motion-fast)] group-open:rotate-180 motion-reduce:transition-none" />
                  </span>
                </summary>
                <div className="grid grid-cols-1 gap-x-5 gap-y-4 border-t border-border-subtle p-4 @min-[34rem]:grid-cols-2">
                  {feats.map((f) => {
                    const m = meta[f];
                    const cats = model.categorical_features[f];
                    const v = values[f] ?? null;
                    const fid = `${uid}-${f}`;
                    const out = !cats && v !== null && v !== "" ? outsideRange(Number(v), m) : null;
                    return (
                      <div key={f} className="min-w-0 space-y-1">
                        <label htmlFor={fid} className="block text-sm font-medium"><code>{f}</code></label>
                        {m?.definition ? <p id={`${fid}-d`} className="text-xs text-muted-foreground">{m.definition}</p> : null}
                        <div className="flex gap-2">
                          {cats ? (
                            <select
                              id={fid}
                              value={v ?? ""}
                              aria-describedby={m?.definition ? `${fid}-d` : undefined}
                              onChange={(e) => update(f, e.target.value === "" ? null : e.target.value)}
                              className="h-11 min-w-0 flex-1 rounded-control border border-border-control bg-surface px-2 text-sm"
                            >
                              <option value="">Unset (scored as unknown)</option>
                              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                          ) : (
                            <input
                              id={fid}
                              data-feature={f}
                              type="number"
                              step="any"
                              inputMode="decimal"
                              value={v ?? ""}
                              placeholder="missing"
                              aria-describedby={[m?.definition ? `${fid}-d` : "", `${fid}-r`].filter(Boolean).join(" ")}
                              onChange={(e) => update(f, e.target.value === "" ? null : e.target.value)}
                              className="h-11 min-w-0 flex-1 rounded-control border border-border-control bg-surface px-3 text-sm tabular"
                            />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              // text the field could not read never reached the form's state, so empty the field itself
                              const field = e.currentTarget.parentElement?.querySelector("input");
                              if (field) field.value = "";
                              update(f, null);
                            }}
                            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-border-control hover:bg-surface-muted"
                            aria-label={`Clear ${f} (send as missing)`}
                          >
                            <Eraser aria-hidden className="size-4" />
                          </button>
                        </div>
                        {!cats ? (
                          <p id={`${fid}-r`} className={cn("text-xs", out ? "text-warning" : "text-muted-foreground")}>
                            {m && m.min !== null && m.max !== null
                              ? `Observed range ${fmtDecimal(m.min, 2)} – ${fmtDecimal(m.max, 2)}; median ${fmtDecimal(m.p50, 2)}.`
                              : "No aggregate statistics for this feature."}
                            {out ? ` Outside the observed range (${out}); it is sent as entered, not clamped.` : ""}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </details>
            ))}
          </div>
        </form>

        <div ref={panel} className="min-w-0 space-y-5 @min-[56rem]:sticky @min-[56rem]:top-20 @min-[56rem]:max-h-[calc(100dvh-6rem)] @min-[56rem]:overflow-y-auto @min-[56rem]:p-1">
          <Button type="submit" form={`${uid}-form`} size="lg" busy={busy} className="w-full">
            {busy ? "Scoring…" : `Score with ${info.title}`}
          </Button>
          <div ref={answer}>
            {result ? (
              <ScoreResultView result={result} baseRate={model.test_metrics.base_rate ?? null} />
            ) : (
              <p className="border-l-2 border-border-control bg-surface-sunken px-4 py-3 text-sm text-muted-foreground">
                No score yet. Press Score to send this vector. The answer appears here: a calibrated probability, the
                contributions behind it and any warnings.
              </p>
            )}
          </div>
        </div>
        </div>
        </div>
      )}

      {/* one sentence for screen readers; the result itself is a labelled region to read at leisure */}
      <p role="status" className="sr-only">
        {result?.res.ok && result.res.data.results[0]
          ? `${TARGET_TEXT[result.target].title}: ${fmtProbability(result.res.data.results[0].probability)} calibrated propensity${result.target === "target_b" ? ", from a SYNTHETIC-label model" : ""}. Scored at ${result.at}; details are in the score result.`
          : ""}
      </p>
    </div>
  );
}

/** How many of a group's fields carry a value; the rest are sent as missing. */
function Completeness({ filled, of }: { filled: number; of: number }) {
  return (
    <>
      <span aria-hidden className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-border-subtle sm:block">
        <span className="block h-full rounded-full bg-muted-foreground transition-[width] duration-[var(--motion-base)]" style={{ width: `${(filled / of) * 100}%` }} />
      </span>
      <span className="tabular">
        {filled} of {of} filled
      </span>
    </>
  );
}

function ScoreResultView({ result, baseRate }: { result: Answer; baseRate: number | null }) {
  const { res, target } = result;
  if (!res.ok) {
    return res.code === "not_configured" ? (
      <NotConfiguredState />
    ) : (
      <ErrorState title={res.code === "invalid_input" ? "The API rejected the input" : "No score was produced"}>
        <p>{res.message}</p>
        {res.details?.length ? <ul className="mt-1 list-disc pl-5">{res.details.map((d) => <li key={d}>{d}</li>)}</ul> : null}
      </ErrorState>
    );
  }
  const r = res.data.results[0];
  if (!r) return <ErrorState title="The API returned no result" />;
  const synthetic = res.data.provenance === "SYNTHETIC";
  return (
    <section
      aria-label="Score result"
      className={cn("space-y-5 rounded-card border border-border-subtle bg-surface p-5 shadow-[var(--elevation-3)]", synthetic ? "edge-b" : "edge-a")}
    >
      {synthetic ? <SyntheticBanner compact>This score comes from a model trained on simulated membership labels.</SyntheticBanner> : null}
      <div className="space-y-2">
        <ProvenanceBadge kind={synthetic ? "synthetic" : "real"} detail={`provenance: ${res.data.provenance}`} />
        <p className="text-sm text-muted-foreground">Calibrated propensity · {TARGET_TEXT[target].title}</p>
        <p data-score className="font-display text-6xl font-semibold leading-none tabular">{fmtProbability(r.probability)}</p>
        <ProbabilityScale probability={r.probability} baseRate={baseRate} tone={synthetic ? "b" : "a"} />
        <p className="text-xs text-muted-foreground">
          Model v{res.data.model_version ?? "— (unverified)"} · scored at {result.at} · raw log-odds {fmtDecimal(r.raw_log_odds, 3)} (base {fmtDecimal(r.base_log_odds, 3)})
        </p>
      </div>
      {result.stale ? (
        <Caveat title="inputs changed">This score is for the inputs submitted at {result.at}. Score again to update it.</Caveat>
      ) : null}
      <p className="text-sm"><strong>Disclaimer from the API:</strong> {res.data.disclaimer}</p>

      <div className="space-y-2">
        <h2 className="text-base font-semibold">Largest model contributions</h2>
        <p className="text-xs text-muted-foreground">TreeSHAP in raw log-odds. Not percentage points of the probability, and not causes.</p>
        <ContributionBars
          caption={`Base ${fmtDecimal(r.base_log_odds, 3)}, raw score ${fmtDecimal(r.raw_log_odds, 3)}`}
          tone={synthetic ? "b" : "a"}
          rows={r.reasons.map((x) => ({ feature: x.feature, value: x.value, contribution: x.contribution_log_odds, direction: x.direction }))}
        />
      </div>

      {r.warnings.length ? (
        <Caveat title={`${r.warnings.length} warning${r.warnings.length > 1 ? "s" : ""} from the API`}>
          <ul className="list-disc pl-5">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Caveat>
      ) : null}
      {r.missing_features.length ? (
        <details className="text-sm">
          <summary className="min-h-9 font-medium">{r.missing_features.length} features were missing and scored as missing</summary>
          <p className="mt-1 text-muted-foreground [overflow-wrap:anywhere]">{r.missing_features.join(", ")}</p>
        </details>
      ) : (
        <p className="text-sm text-muted-foreground">No features were missing.</p>
      )}
    </section>
  );
}

/** The probability on a 0 to 100% line, with the model's test-fold base rate (from the API) to read it against. */
function ProbabilityScale({ probability, baseRate, tone }: { probability: number; baseRate: number | null; tone: "a" | "b" }) {
  return (
    <div className="space-y-1 pt-1">
      <div aria-hidden className="relative h-2 rounded-full bg-border-subtle">
        <span className={cn("absolute inset-y-0 left-0 rounded-full", tone === "a" ? "bg-target-a" : "bg-target-b")} style={{ width: `${(probability * 100).toFixed(2)}%` }} />
        {baseRate === null ? null : <span className="absolute -inset-y-1 w-0.5 bg-foreground" style={{ left: `${(baseRate * 100).toFixed(2)}%` }} />}
      </div>
      {baseRate === null ? null : (
        <p className="text-xs text-muted-foreground">
          The mark is this model&apos;s {tone === "b" ? "SYNTHETIC " : ""}test-fold base rate, {fmtPct(baseRate)}.
        </p>
      )}
    </div>
  );
}
