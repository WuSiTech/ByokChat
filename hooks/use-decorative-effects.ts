"use client";

import { useEffect, useState } from "react";

/**
 * Decorative landing-page effects (WebGL orb, 225-line magnet grid, canvas
 * click sparks, custom cursor, fuzzy headline) are pure eye candy and together
 * pull in ~100 KB of chunks plus a per-frame animation loop each.
 *
 * They are only mounted when the device can afford them: large viewport, no
 * reduced-motion preference, no data saver, not a 2G/3G connection — and only
 * once the browser is idle, so they never compete with first paint.
 */
export function useDecorativeEffects(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.innerWidth < 768) return;

    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;

    if (connection?.saveData) return;
    if (connection?.effectiveType && /(^|-)2g$|3g/.test(connection.effectiveType)) {
      return;
    }

    let idleHandle: number | undefined;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(() => setEnabled(true), {
        timeout: 2500,
      });
    } else {
      timeoutHandle = setTimeout(() => setEnabled(true), 1500);
    }

    return () => {
      if (idleHandle !== undefined && window.cancelIdleCallback) {
        window.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
    };
  }, []);

  return enabled;
}
