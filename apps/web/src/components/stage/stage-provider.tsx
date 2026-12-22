"use client";

import { Pause, Play } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/components/ui/use-motion";
import { drawsInSoftware, fit } from "./fit";
import { NARROW, type Formation } from "./formations";
import type { Stage, StageData } from "./stage";

type Controls = {
  /** the live scene is running */ live: boolean;
  setShare: (percent: number) => void;
  setLayer: (layer: number | null) => void;
  poke: (index: number) => void;
};
const WIDE = "(min-width: 64rem) and (pointer: fine)";
/** The pictures of the empty sets, fetched before the scene takes over, so no shelf is ever missing under the groceries. */
function emptySets() {
  const seen = new Set<string>();
  const load = (el: HTMLElement) => {
    const style = getComputedStyle(el);
    const slot = el.closest<HTMLElement>("[data-stage-slot]")!.dataset.stageSlot as Formation;
    const narrow = NARROW[slot] && window.matchMedia(NARROW[slot]).matches && style.getPropertyValue("--set-narrow");
    const url = /url\(["']?([^"')]+)/.exec(narrow || style.getPropertyValue("--set"))?.[1];
    if (!url || seen.has(url)) return null;
    seen.add(url);
    const image = new Image();
    image.src = url;
    return image.decode().catch(() => {});
  };
  const windows = [...document.querySelectorAll<HTMLElement>(".stage-window")];
  const near = windows.filter((el) => el.getBoundingClientRect().top < window.innerHeight * 2);
  const first = Promise.all(near.map(load));
  void first.then(() => windows.forEach(load));
  return Promise.race([first, new Promise((done) => window.setTimeout(done, 5000))]);
}
const Context = createContext<Controls>({ live: false, setShare: () => {}, setLayer: () => {}, poke: () => {} });
export const useStage = () => useContext(Context);

/**
 * Starts the live scene once the page itself is ready: the headline, the text and every button work before
 * any 3D code is requested.
 */
export function StageProvider({ data, children, wideOnly = false }: { data: StageData; children: ReactNode; /** workspace: only beside a mouse and on a wide window; elsewhere nothing is downloaded */ wideOnly?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const share = useRef(10);
  const [state, setState] = useState<"still" | "live">("still");
  /** the visitor pressed Play 3D scene */
  const [asked, setAsked] = useState(false);
  const [offer, setOffer] = useState(false);
  const [paused, setPaused] = useState(false);
  const [touched, setTouched] = useState(false);
  const calm = useReducedMotion();

  useEffect(() => {
    let cancelled = false;
    let idle = 0;
    let canvas: HTMLCanvasElement | null = null;
    /** Ends the scene and gives its drawing context back: browsers allow only a few. */
    const end = () => {
      stage.current?.dispose();
      stage.current = null;
      canvas?.remove();
    };
    const start = async () => {
      if (wideOnly && (calm || !window.matchMedia(WIDE).matches)) return;
      // a new canvas for every start: a lost or returned drawing context cannot be used again
      const fresh = document.createElement("canvas");
      const gl = fit(fresh, calm, asked);
      setOffer(gl === "ask");
      if (typeof gl === "string") return;
      const giveBack = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
      const giveUp = () => {
        end();
        giveBack();
        setAsked(false);
        setState("still");
        setOffer(true);
      };
      const font = getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";
      const phone = window.matchMedia("(max-width: 47.99rem), (pointer: coarse)").matches;
      try {
        const [{ Stage: Live, prepare }] = await Promise.all([import("./stage"), document.fonts.load(`800 40px ${font}`).catch(() => [])]);
        const soft = drawsInSoftware(gl);
        const parts = await prepare(font, phone, soft, () => cancelled);
        if (!parts || cancelled || !host.current || !words.current) return giveBack();
        canvas = fresh;
        canvas.className = "stage-canvas";
        canvas.setAttribute("aria-hidden", "true");
        host.current.append(canvas);
        const events = { ready: () => setState("live"), lost: giveUp, touched: () => setTouched(true) };
        stage.current = new Live(canvas, gl, words.current, data, events, phone, parts, emptySets(), soft);
        stage.current.setShare(share.current);
      } catch {
        giveUp(); // the pictures are still there
      }
    };
    if (window.requestIdleCallback) idle = window.requestIdleCallback(() => void start(), { timeout: 1800 });
    else idle = window.setTimeout(() => void start(), 300) as unknown as number;
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      end();
      setState("still");
    };
  }, [calm, data, asked, wideOnly]);

  // the workspace keeps one scene across its pages: on a new page the groceries fly to its header
  const pathname = usePathname();
  useEffect(() => stage.current?.refresh(), [pathname]);

  const controls = useMemo<Controls>(
    () => ({
      live: state === "live",
      setShare: (percent) => {
        share.current = percent;
        stage.current?.setShare(percent);
      },
      setLayer: (layer) => stage.current?.setLayer(layer),
      poke: (index) => stage.current?.poke(index),
    }),
    [state],
  );

  return (
    <Context.Provider value={controls}>
      <div data-stage={state} data-touched={touched || undefined} className="group/stage">
        <div ref={host} className="contents" />
        <div ref={words} aria-hidden className="stage-words" />
        {/* first in the page's order, though it sits in a corner: the control that stops the motion comes before the motion */}
        {state === "live" || offer ? (
          <button
            type="button"
            aria-label={state !== "live" ? "Play 3D scene" : paused ? "Play motion" : "Pause motion"}
            className={`key key-plain fixed bottom-5 right-4 z-20 min-h-11 text-sm sm:right-6 ${state === "live" ? "w-11" : "max-sm:w-11 sm:px-3.5"}`}
            onClick={() => {
              if (state !== "live") {
                setOffer(false);
                setAsked(true);
                return;
              }
              stage.current?.setPaused(!paused);
              setPaused(!paused);
            }}
          >
            {state === "live" && !paused ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            {state === "live" ? null : <span className="max-sm:hidden">Play 3D scene</span> /* on a phone the words would cover the main button */}
          </button>
        ) : null}
        {children}
      </div>
    </Context.Provider>
  );
}
