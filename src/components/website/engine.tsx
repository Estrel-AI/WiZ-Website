"use client";

import IconFor from "@/src/components/website/icon-for";
import { useAuto } from "@/src/components/website/use-auto";
import { useSiteText } from "@/src/components/website/site-text";
import type { ArchitectureStack, LandingContent } from "@/src/types/site";

const TONES = ["var(--wz-orange)", "var(--wz-magenta)", "#7c3aed", "var(--wz-blue2)"];

/**
 * The Platform architecture as floors of a building; scrolling lights them up one by one.
 * Floors come from Platform Content > Architecture, so both pages always match.
 */
export default function Engine({ engine, stack, head }: { engine: LandingContent["engine"]; stack: ArchitectureStack; head?: React.ReactNode }) {
  const tx = useSiteText();
  const layers = stack.layers ?? [];
  const navy = "var(--wz-navy)";
  // Top floor is where results reach people; data and integrations are the ground floor.
  const floors = [
    ...layers.map((layer, i) => ({ title: layer.name, tag: layer.note, items: layer.chips, extraTitle: layer.extraTitle, extra: layer.extra, tone: TONES[i % TONES.length] })),
    { title: tx("floors.ground", "Data and Integrations"), tag: tx("floors.foundation", "What WiiZ connects to"), items: stack.sources.chips, extraTitle: stack.outputs.title, extra: stack.outputs.chips, tone: navy },
  ];
  // Floors light up on their own, top to bottom; a tap holds one.
  const tabs = useAuto(floors.length, 3500);

  if (!layers.length) return null;

  return (
    <div className="wz-engine-box mx-auto max-w-5xl">
      {head}
      <div data-tabs="" data-auto="3500" className="mt-5 flex flex-col gap-4 md:grid md:grid-cols-[1.1fr_0.9fr] md:items-center md:gap-8">
        <ol className="wz-tower md:order-2" aria-label={engine.heading}>
          {floors.map((floor, i) => (
            <li key={i} data-order={String(i)}>
              <button {...tabs.pick(i)} className="wz-storey" style={{ "--tone": floor.tone, "--below": floors.length - 1 - i } as React.CSSProperties}>
                <span className="wz-link" aria-hidden />
                <span className="wz-storey-top" aria-hidden />
                <span className="wz-storey-side" aria-hidden />
                <IconFor label={floor.title} className="wz-storey-icon h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1">{floor.title}</span>
              </button>
            </li>
          ))}
        </ol>

            <div className="grid md:order-1 md:self-stretch [&>div]:col-start-1 [&>div]:row-start-1">
              {floors.map((floor, i) => (
                <div key={i} {...tabs.panel(i)} className="wz-floor-panel rounded-2xl border border-[var(--wz-line)] border-t-4 border-t-[var(--tone)] bg-white px-4 py-3 shadow-[0_14px_34px_rgba(14,30,69,0.08)] md:p-6" style={{ "--tone": floor.tone } as React.CSSProperties}>
                  <p className="text-xs font-bold text-[var(--tone)]">{floor.tag}</p>
                  <h3 className="wz-title mt-0.5 text-base font-bold leading-tight text-[var(--wz-navy)] md:text-xl">{floor.title}</h3>
                  {[{ heading: "", list: floor.items }, { heading: floor.extraTitle, list: floor.extra }].filter((group) => group.list.length).map((group, k) => (
                    <div key={k} className="mt-2 border-t border-[var(--wz-line)] pt-2 md:mt-4 md:pt-4">
                      {group.heading ? <p className="mb-1 text-xs font-bold capitalize text-[var(--wz-mute)] md:mb-2">{group.heading}</p> : null}
                      <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 md:gap-y-2">
                        {group.list.map((item) => (
                          <li key={item} className="wz-floor-item text-xs font-semibold leading-snug text-[var(--wz-navy)] md:text-sm">{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
      </div>
      <div className="mt-4 rounded-2xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-3">
        <dl className="grid gap-3 text-center md:grid-cols-3">
          {stack.bars.map((bar) => (
            <div key={bar.title}>
              <dt className="text-xs font-bold capitalize text-[var(--wz-orange)]">{bar.title}</dt>
              <dd className="mt-1 text-xs font-semibold text-[var(--wz-navy)]">{bar.chips.join(" · ")}</dd>
            </div>
          ))}
        </dl>
        {engine.leaders.length ? <p className="mt-3 text-center text-xs text-[var(--wz-mute)]"><b className="capitalize text-[var(--wz-navy)]">{engine.leadersTitle}:</b> {engine.leaders.join(" · ")}</p> : null}
        {engine.banner ? <p className="mt-1 text-center text-xs font-bold text-[var(--wz-navy)]">{engine.banner}</p> : null}
      </div>
    </div>
  );
}
