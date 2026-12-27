"use client";

import { useEffect, useState } from "react";

/**
 * Returns milliseconds remaining until `expiresAt`, or 0 when there is no
 * deadline. Ticks four times a second so the seconds display never skips.
 */
export function useCountdown(expiresAt?: number): number {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) {
      setRemaining(0);
      return;
    }

    const tick = () => {
      setRemaining(Math.max(0, expiresAt - Date.now()));
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  return remaining;
}
