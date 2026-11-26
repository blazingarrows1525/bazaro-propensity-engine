"use client";

import { useObservatory } from "./observatory/observatory-context";
import { CutControl } from "./observatory/stop-note";

/**
 * The cut-off slider in the Decide chapter. It moves the gold plane in the scene, so it exists only
 * while the 3D view is running beside the chapters (≥ 1024 px); anywhere else it would do nothing.
 */
export function DecideCut() {
  const { live, wide, cut, setCut } = useObservatory();
  if (!live || !wide) return null;
  return (
    <div className="max-w-sm rounded-card border border-border-subtle bg-surface p-4">
      <CutControl cut={cut} onCut={setCut} />
    </div>
  );
}
