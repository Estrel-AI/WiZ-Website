"use client";

import { useAuto } from "@/src/components/website/use-auto";
import IconFor from "@/src/components/website/icon-for";
import type { PlatformContent } from "@/src/types/site";

const TONES = ["var(--wz-orange)", "var(--wz-magenta)", "#5b86ff"];

/** The three layers of the platform as thin glass plates; each lights up in turn. */
export default function PlatformLayers({ layers }: { layers: PlatformContent["banner"]["layers"] }) {
  const tabs = useAuto(layers.length, 3000);
  if (!layers?.length) return null;

  return (
    <ol data-tabs="" data-auto="3000" className="wz-glass-stack mx-auto w-full max-w-md">
      {layers.map((layer, i) => (
        <li key={`${layer.name}-${i}`} data-order={String(i)} style={{ "--tone": TONES[i % TONES.length] } as React.CSSProperties}>
          <button {...tabs.pick(i)} className="wz-glass">
            <IconFor label={layer.name} className="wz-glass-icon h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1 text-right">
              <span className="block text-xs font-semibold capitalize tracking-[0.08em] text-[var(--wz-mute)]">{layer.level}</span>
              <span className="wz-title mt-1 block text-base font-semibold leading-tight text-[var(--wz-navy)]">{layer.name}</span>
              {layer.text ? <span className="block text-xs text-[var(--wz-mute)]">{layer.text}</span> : null}
              <span className="mt-1 block text-xs text-[var(--wz-mute)]">{layer.items.join("  \u00b7  ")}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
