"use client";

import { useEffect, useState, type ElementType } from "react";
import { Check, ChevronLeft, ChevronRight, Play } from "lucide-react";

export type Capability = { id: string; label: string; title: string; body: string; points: string[]; Icon: ElementType; kind: "video" | "embed" | "image" | null; src: string; url: string };

const youtubeId = (url: string) => /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(url)?.[1];
const arrow = "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--wz-line)] bg-white text-[var(--wz-navy)] hover:border-[var(--wz-blue2)]";

/** One capability at a time. Every panel shares the same space, so the page never jumps. */
export default function Capabilities({ items, onPlay }: { items: Capability[]; onPlay: (item: Capability) => void }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const count = items.length;

  useEffect(() => {
    if (!auto || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % count), 6000);
    return () => window.clearInterval(timer);
  }, [auto, count]);

  if (!count) return null;
  const choose = (i: number) => { setAuto(false); setActive((i + count) % count); };
  const pick = (i: number) => ({ type: "button" as const, "data-pick": String(i), "data-on": active === i, "aria-pressed": active === i, onClick: () => choose(i) });

  return (
    <div data-tabs="" data-auto="6000" className="mx-auto max-w-6xl">
      <div className="wz-tiles grid grid-cols-3 gap-2.5 md:flex md:flex-wrap md:justify-center md:gap-3">
        {items.map((item, i) => (
          <button key={item.id} {...pick(i)} data-order={i} className="wz-tile flex cursor-pointer flex-col items-center justify-center gap-1.5 min-h-[4rem] px-1.5 py-3 text-center text-xs font-semibold leading-tight md:min-w-[118px] md:px-4 md:py-4 md:text-sm">
            {item.label}
          </button>
        ))}
      </div>

      <div className="wz-frost mt-6 grid rounded-2xl md:mt-8">
        {items.map((item, i) => {
          const video = youtubeId(item.url);
          return (
            <div key={item.id} data-panel={i} data-on={active === i} className="!grid content-start gap-5 p-4 [grid-area:1/1] data-[on=false]:invisible md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-center md:gap-8 md:p-8">
              <div className="order-2 min-w-0 md:order-1">
                <h3 className="text-xl font-bold text-[var(--wz-navy)] md:text-2xl">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--wz-mute)]">{item.body}</p>
                <ul className="mt-4 space-y-2">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-[var(--wz-navy)]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--wz-orange)]" />{point}</li>
                  ))}
                </ul>
              </div>
              <div className="order-1 min-w-0 md:order-2">
                {item.kind ? (
                  <button type="button" data-video={item.url} onClick={() => { setAuto(false); onPlay(item); }} aria-label={`Watch: ${item.title}`} className="relative block aspect-video w-full cursor-pointer overflow-hidden rounded-xl bg-[var(--wz-navy)] bg-cover bg-center shadow-lg" style={video ? { backgroundImage: `url(https://i.ytimg.com/vi/${video}/hqdefault.jpg)` } : undefined}>
                    {item.kind === "image" ? <img src={item.src} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
                    {item.kind === "video" ? <video src={item.src} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" /> : null}
                    <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/95 shadow-xl"><Play className="ml-1 h-6 w-6 text-[var(--wz-navy)]" /></span>
                  </button>
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-[var(--wz-navy)] p-6 text-center text-xl font-bold text-white">{item.label}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <button type="button" data-step="-1" aria-label="Previous capability" onClick={() => choose(active - 1)} className={arrow}><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex items-center gap-1.5">
          {items.map((item, i) => (
            <button key={item.id} {...pick(i)} aria-label={item.label} className="h-2 w-2 cursor-pointer rounded-full bg-[#c6cfe4] transition-all data-[on=true]:w-6 data-[on=true]:bg-[var(--wz-orange)]" />
          ))}
        </div>
        <button type="button" data-step="1" aria-label="Next capability" onClick={() => choose(active + 1)} className={arrow}><ChevronRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
}
