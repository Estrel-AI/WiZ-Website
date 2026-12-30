"use client";

import { useEffect, useState } from "react";

/** Plays through items on its own; stops when the visitor picks one. */
export function useAuto(count: number, ms = 3200) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || count < 2) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % count), ms);
    return () => window.clearInterval(timer);
  }, [auto, count, ms]);
  return {
    pick: (i: number) => ({ type: "button" as const, "data-pick": String(i), "data-on": active === i, "aria-pressed": active === i, onClick: () => { setAuto(false); setActive(i); } }),
    panel: (i: number) => ({ "data-panel": String(i), "data-on": active === i }),
  };
}
