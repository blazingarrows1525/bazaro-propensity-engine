"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * A focused button that becomes disabled while busy loses focus to <body> in Chromium (focus
 * fix-up), so a keyboard user loses their place. Remember whether it had focus when it went busy
 * and, when it settles, give focus back unless the visitor has moved on meanwhile.
 */
export function useKeepFocusWhileBusy<T extends HTMLElement>(busy: boolean) {
  const ref = useRef<T>(null);
  const hadFocus = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (busy) {
      // runs in the commit, before the browser's focus fix-up
      hadFocus.current = document.activeElement === el;
      return;
    }
    if (!hadFocus.current) return;
    hadFocus.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) el.focus();
  }, [busy]);
  return ref;
}
