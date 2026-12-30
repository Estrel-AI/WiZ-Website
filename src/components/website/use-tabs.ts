"use client";

import { useState } from "react";

/**
 * Show-one-at-a-time behaviour. The state is mirrored in data attributes, so the styling
 * (and the offline preview, which has no React) only needs to flip data-on.
 */
export function useTabs(initial = "0") {
  const [active, setActive] = useState(initial);
  return {
    active,
    setActive,
    pick: (id: string) => ({ type: "button" as const, "data-pick": id, "data-on": active === id, "aria-pressed": active === id, onClick: () => setActive(id) }),
    panel: (id: string) => ({ "data-panel": id, "data-on": active === id }),
  };
}
