"use client";

import { createContext, useContext } from "react";
import { hl as colour } from "@/src/components/website/hl";

/** Wording changed in Admin > Page Text. Anything not changed uses the text in the code. */
const Overrides = createContext<Record<string, string>>({});

export function SiteTextProvider({ value, children }: { value: Record<string, string>; children: React.ReactNode }) {
  return <Overrides.Provider value={value}>{children}</Overrides.Provider>;
}

export function useSiteText() {
  const overrides = useContext(Overrides);
  return (key: string, fallback: string) => overrides[key] || fallback;
}

export function T({ k, d, hl }: { k: string; d: string; hl?: boolean }) {
  const text = useSiteText()(k, d);
  return <>{hl ? colour(text) : text}</>;
}
