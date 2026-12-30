"use client";

import { Fragment, useEffect, useState } from "react";
import { ArrowUp, Check, ChevronDown, Pause, Play } from "lucide-react";
import IconFor from "@/src/components/website/icon-for";
import { useSiteText } from "@/src/components/website/site-text";
import { useTabs } from "@/src/components/website/use-tabs";
import type { ArchitectureStack } from "@/src/types/site";

const label = "text-xs font-bold capitalize tracking-[0.14em] text-[var(--wz-mute)]";
const lit = "data-[on=true]:border-[var(--wz-orange)] data-[on=true]:shadow-[0_10px_28px_rgba(240,90,40,0.18)]";

export default function Architecture({ stack }: { stack: ArchitectureStack }) {
  const tx = useSiteText();
  const journey = stack.journey ?? [];
  const tabs = useTabs("intro");
  const [playing, setPlaying] = useState(false);

  const idOf = (at: string) => {
    if (at === "sources" || at === "outputs") return "sources";
    const index = stack.layers.findIndex((layer) => layer.name.toLowerCase() === at.trim().toLowerCase());
    return index < 0 ? "intro" : `layer-${index}`;
  };
  const stepsAt = (id: string) => journey.map((step, i) => ({ ...step, number: i + 1 })).filter((step) => idOf(step.at) === id);

  useEffect(() => {
    if (!playing) return;
    let index = 0;
    tabs.setActive(idOf(journey[0]?.at ?? ""));
    const timer = window.setInterval(() => {
      index += 1;
      if (index >= journey.length) return setPlaying(false);
      tabs.setActive(idOf(journey[index].at));
    }, 2600);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const pick = (id: string) => ({ ...tabs.pick(id), onClick: () => { setPlaying(false); tabs.setActive(id); } });

  const badge = (id: string) =>
    stepsAt(id).map((step) => <span key={step.number} className="wz-grad-bg flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">{step.number}</span>);

  const chip = (text: string, i: number) => (
    <span key={`${text}-${i}`} className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--wz-line)] bg-white px-2.5 py-2 text-xs font-semibold leading-tight text-[var(--wz-navy)] md:text-xs">
      <IconFor label={text} className="h-4 w-4 shrink-0 text-[var(--wz-blue)]" />{text}
    </span>
  );

  /** One layer: closed until picked, on every screen size. */
  const row = (id: string, name: string, note: string, groups: { heading: string; list: string[] }[]) => (
    <button {...pick(id)} key={id} className="group block w-full cursor-pointer border-b border-l-4 border-b-[var(--wz-line)] border-l-[var(--wz-blue-light)] bg-white p-3 text-left transition last:border-b-0 data-[on=true]:border-l-[var(--wz-orange)] data-[on=true]:bg-[#fff8f1] md:px-5 md:py-4">
      <span className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="wz-title block text-sm font-bold text-[var(--wz-navy)] md:text-[0.9375rem]">{name}</span>
          <span className="block text-xs text-[var(--wz-mute)]">{note}</span>
        </span>
        <span className="flex gap-1">{badge(id)}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--wz-mute)] group-data-[on=true]:rotate-180" />
      </span>
      <span className="mt-3 hidden grid-cols-2 gap-1.5 group-data-[on=true]:grid md:grid-cols-3 lg:grid-cols-4">
        {groups.filter((g) => g.list.length).map((g, n) => (
          <Fragment key={n}>
            {g.heading ? <span className={`${label} col-span-full mt-1`}>{g.heading}</span> : null}
            {g.list.map(chip)}
          </Fragment>
        ))}
      </span>
    </button>
  );

  const ground = tx("floors.ground", "Data and Integrations");
  const groundNote = tx("floors.foundation", "What WiiZ connects to");

  return (
    <div className="mx-auto mt-8 max-w-6xl" data-tabs="">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {journey.length ? (
          <button type="button" data-play="" onClick={() => setPlaying((value) => !value)} className="bg-[var(--wz-blue)] inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white">
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{tx("arch.play", "Follow a request through the platform")}
          </button>
        ) : null}
        <span className="text-sm text-[var(--wz-mute)]">{tx("arch.hint", "or tap any layer")}</span>
      </div>
      {journey.map((step, i) => <span key={i} data-order={idOf(step.at)} hidden />)}

      <div aria-live="polite" className="mx-auto mt-4 flex min-h-[112px] max-w-3xl flex-col justify-center rounded-2xl border border-[var(--wz-line)] bg-white px-4 py-3 text-center md:min-h-[88px]">
        <div {...tabs.panel("intro")}>
          <p className="text-base font-bold text-[var(--wz-navy)] md:text-lg">{tx("arch.introTitle", "One platform, from enterprise data to business outcomes")}</p>
          <p className="text-sm text-[var(--wz-mute)]">{tx("arch.introText", "Illustrative example: follow a customer complaint from the first message to the reply.")}</p>
        </div>
        {[...stack.layers.map((layer, i) => ({ id: `layer-${i}`, name: layer.name, note: layer.note })), { id: "sources", name: ground, note: groundNote }].map((item) => (
          <div key={item.id} {...tabs.panel(item.id)}>
            <p className="text-base font-bold text-[var(--wz-navy)] md:text-lg">{item.name}</p>
            {stepsAt(item.id).length
              ? stepsAt(item.id).map((step) => <p key={step.number} className="text-sm text-[var(--wz-mute)]"><b className="text-[var(--wz-orange)]">{step.number}.</b> {step.text}</p>)
              : <p className="text-sm text-[var(--wz-mute)]">{item.note}</p>}
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        <div className="overflow-hidden rounded-2xl border border-[var(--wz-line)]">
          {stack.layers.map((layer, index) => row(`layer-${index}`, layer.name, layer.note, [{ heading: "", list: layer.chips }, { heading: layer.extraTitle, list: layer.extra }]))}
        </div>
        <ArrowUp className="mx-auto h-5 w-5 text-[var(--wz-orange)]" aria-hidden />
        <div className="overflow-hidden rounded-2xl border border-[var(--wz-line)]">
          {row("sources", ground, groundNote, [{ heading: stack.sources.title, list: stack.sources.chips }, { heading: stack.outputs.title, list: stack.outputs.chips }])}
        </div>
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {stack.bars.map((bar, index) => (
          <div key={`${bar.title}-${index}`} className="rounded-2xl bg-[var(--wz-navy)] p-4 text-white md:last:odd:col-span-2">
            <p className="text-xs font-bold capitalize tracking-[0.14em] text-[var(--wz-accent-soft)]">{bar.title}</p>
            <span className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 md:flex md:flex-wrap">
              {bar.chips.map((c, i) => <span key={`${c}-${i}`} className="inline-flex items-start gap-1.5 text-xs font-semibold"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--wz-accent)]" />{c}</span>)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
