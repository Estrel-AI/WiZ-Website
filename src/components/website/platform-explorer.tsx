"use client";

import { hl } from "@/src/components/website/hl";
import { useSiteText } from "@/src/components/website/site-text";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronRight, RefreshCw } from "lucide-react";
import IconFor from "@/src/components/website/icon-for";
import { useTabs } from "@/src/components/website/use-tabs";
import type { PlatformContent } from "@/src/types/site";

type Section = PlatformContent["sections"][number];
type CardData = Section["cards"][number];

const box = "rounded-2xl border border-[var(--wz-line)] bg-white";
const name = "text-base font-bold text-[var(--wz-navy)]";

function Tiles({ points, columns = "grid-cols-3 sm:grid-cols-4" }: { points: string[]; columns?: string }) {
  return (
    <ul className={`grid gap-2 ${columns}`}>
      {points.map((point, i) => (
        <li key={`${point}-${i}`} className="flex flex-col items-center gap-1.5 rounded-xl bg-[var(--wz-soft)] px-1.5 py-3 text-center text-xs font-semibold leading-tight text-[var(--wz-navy)]">
          <IconFor label={point} className="h-5 w-5 text-[var(--wz-blue)]" />{point}
        </li>
      ))}
    </ul>
  );
}

/** Node positions, in a 360 x 220 drawing, for each way agents can work together. */
type Shape = { nodes: [number, number, string?][]; links: [number, number][] };
function shapeFor(pattern: string): Shape {
  const hub = (lead: string): Shape => ({ nodes: [[180, 45, lead], [60, 170], [180, 170], [300, 170]], links: [[0, 1], [0, 2], [0, 3]] });
  if (/single/i.test(pattern)) return { nodes: [[180, 110]], links: [] };
  if (/sequen/i.test(pattern)) return { nodes: [[45, 110], [135, 110], [225, 110], [315, 110]], links: [[0, 1], [1, 2], [2, 3]] };
  if (/supervisor/i.test(pattern)) return hub("S");
  if (/router/i.test(pattern)) return hub("R");
  if (/planner/i.test(pattern)) return { nodes: [[50, 110, "P"], [180, 55], [180, 165], [310, 110]], links: [[0, 1], [0, 2], [1, 3], [2, 3]] };
  if (/hierarch/i.test(pattern)) return { nodes: [[180, 30], [95, 110], [265, 110], [50, 190], [140, 190], [220, 190], [310, 190]], links: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]] };
  if (/human/i.test(pattern)) return { nodes: [[50, 110], [180, 110, "H"], [310, 110]], links: [[0, 1], [1, 2]] };
  if (/agent to agent|agent-to-agent/i.test(pattern)) return { nodes: [[90, 110], [270, 110]], links: [[0, 1]] };
  return { nodes: [[180, 35], [70, 110], [290, 110], [120, 190], [240, 190]], links: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 2], [0, 3]] };
}

function Pattern({ pattern }: { pattern: string }) {
  const { nodes, links } = shapeFor(pattern);
  return (
    <svg viewBox="0 0 360 220" className="mx-auto h-auto w-full max-w-md" role="img" aria-label={pattern}>
      {links.map(([a, b]) => <path key={`${a}-${b}`} d={`M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}`} className="wz-flow" stroke="var(--wz-orange)" strokeWidth="2" fill="none" />)}
      {nodes.map(([x, y, mark], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="22" fill={mark ? "var(--wz-orange)" : "var(--wz-navy)"} />
          <text x={x} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{mark ?? "A"}</text>
        </g>
      ))}
    </svg>
  );
}

function Patterns({ cards }: { cards: CardData[] }) {
  const [types, patterns, ...rest] = cards;
  const tabs = useTabs("3");
  if (!patterns) return <Grid cards={cards} />;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className={`${box} p-5`} data-tabs="">
        <p className={name}>{patterns.title}</p>
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {patterns.points.map((point, i) => <button key={i} {...tabs.pick(String(i))} className="cursor-pointer rounded-full border border-[var(--wz-line)] px-3 py-1.5 text-xs font-semibold text-[var(--wz-navy)] data-[on=true]:border-transparent data-[on=true]:bg-[var(--wz-navy)] data-[on=true]:text-white">{point}</button>)}
        </div>
        {patterns.points.map((point, i) => <div key={i} {...tabs.panel(String(i))} className="mt-4"><Pattern pattern={point} /></div>)}
      </div>
      <div className={`${box} p-5`}>
        <p className={name}>{types.title}</p>
        <div className="mt-3"><Tiles points={types.points} /></div>
        {rest.map((card) => (
          <div key={card.title} className="mt-5">
            <p className={name}>{card.title}</p>
            <div className="mt-3"><Tiles points={card.points} columns="grid-cols-3" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Columns joined by arrows: one stage leads to the next. */
function Stages({ cards }: { cards: CardData[] }) {
  return (
    <div className="flex flex-col items-stretch gap-2 lg:flex-row">
      {cards.map((card, i) => (
        <div key={`${card.title}-${i}`} className="contents">
          {i ? <><ArrowRight className="hidden h-5 w-5 shrink-0 self-center text-[var(--wz-orange)] lg:block" /><ArrowDown className="h-5 w-5 self-center text-[var(--wz-orange)] lg:hidden" /></> : null}
          <div className={`${box} min-w-0 flex-1 p-4`}>
            <p className="flex items-center gap-2"><span className="wz-grad-bg flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white">{i + 1}</span><span className={name}>{card.title}</span></p>
            <div className="mt-3">
              {card.points.length === 1 ? (
                <div className="flex flex-col items-center gap-3 rounded-xl bg-[var(--wz-soft)] p-4 text-center text-sm text-[var(--wz-navy)]"><IconFor label={card.title} className="h-10 w-10 text-[var(--wz-blue)]" />{card.points[0]}</div>
              ) : <Tiles points={card.points} columns="grid-cols-3 lg:grid-cols-2" />}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** WiiZ in the middle, what it connects to around it. */
function Hub({ cards }: { cards: CardData[] }) {
  return (
    <div className="relative grid gap-4 md:grid-cols-2 md:gap-x-32">
      {cards.map((card, i) => (
        <div key={`${card.title}-${i}`} className={`${box} p-4`}>
          <p className={name}>{card.title}</p>
          <div className="mt-3"><Tiles points={card.points} columns="grid-cols-3" /></div>
        </div>
      ))}
      <div className="pointer-events-none absolute inset-0 m-auto hidden h-24 w-24 items-center justify-center rounded-full bg-[image:var(--wz-warm)] p-[3px] shadow-xl md:flex">
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[var(--wz-navy)] text-xl font-extrabold text-white">WiiZ</span>
      </div>
    </div>
  );
}

/** A repeating cycle: pick a stage to see what happens there. */
function Loop({ cards }: { cards: CardData[] }) {
  const tabs = useTabs("0");
  return (
    <div data-tabs="" className="grid items-center gap-6 lg:grid-cols-2">
      <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-x-16 gap-y-12">
        {cards.map((card, i) => (
          <button key={i} {...tabs.pick(String(i))} className={`${box} flex cursor-pointer flex-col items-center gap-2 p-5 data-[on=true]:border-[var(--wz-orange)] data-[on=true]:shadow-[0_10px_28px_rgba(240,90,40,0.18)] ${i === 2 ? "order-4" : i === 3 ? "order-3" : ""}`}>
            <IconFor label={card.title} className="h-7 w-7 text-[var(--wz-blue)]" /><span className={name}>{card.title}</span>
          </button>
        ))}
        <RefreshCw className="pointer-events-none absolute inset-0 m-auto h-10 w-10 text-[var(--wz-orange)]" aria-hidden />
      </div>
      <div>
        {cards.map((card, i) => (
          <div key={i} {...tabs.panel(String(i))} className={`${box} p-5`}>
            <p className={name}>{card.title}</p>
            <div className="mt-3"><Tiles points={card.points} columns="grid-cols-3" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Grid({ cards }: { cards: CardData[] }) {
  return (
    <div className={`grid gap-4 md:grid-cols-2 ${cards.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
      {cards.map((card, i) => (
        <div key={`${card.title}-${i}`} className={`${box} p-5 text-center`}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--wz-navy)] text-white"><IconFor label={card.title} className="h-7 w-7" /></span>
          <p className={`${name} mt-3`}>{card.title}</p>
          <ul className="mt-3 space-y-1.5 text-left">
            {card.points.map((point, p) => <li key={p} className="flex items-center gap-2 text-xs font-semibold text-[var(--wz-navy)]"><IconFor label={point} className="h-4 w-4 shrink-0 text-[var(--wz-blue)]" />{point}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

const VISUALS = { patterns: Patterns, stages: Stages, hub: Hub, loop: Loop, grid: Grid };

export default function PlatformExplorer({ sections }: { sections: Section[] }) {
  const tx = useSiteText();
  const tabs = useTabs("0");
  return (
    <div data-tabs="" className="mx-auto max-w-6xl">
      <p className="mb-3 text-center text-sm text-[var(--wz-mute)]">{tx("explorer.hint", "Follow the steps from left to right, or tap any one.")}</p>
      <div className="grid grid-cols-4 gap-1.5 md:flex md:items-center md:justify-center md:gap-0">
        {sections.map((section, i) => (
          <div key={i} className="contents">
            {i ? <ChevronRight className="hidden h-4 w-4 shrink-0 text-[var(--wz-orange)] md:block" aria-hidden /> : null}
            <button {...tabs.pick(String(i))} className="group flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-[var(--wz-line)] px-1 py-2 text-xs font-bold leading-tight text-[var(--wz-mute)] data-[on=true]:border-[var(--wz-navy)] data-[on=true]:bg-[var(--wz-navy)] data-[on=true]:text-white md:flex-row md:gap-2 md:rounded-full md:px-3 md:py-2 md:text-sm">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--wz-tint)] text-xs text-[var(--wz-navy)] group-data-[on=true]:bg-[var(--wz-orange)] group-data-[on=true]:text-white">{i + 1}</span>{section.eyebrow}
            </button>
          </div>
        ))}
      </div>
      {sections.map((section, i) => {
        const Visual = VISUALS[section.visual as keyof typeof VISUALS] ?? Grid;
        return (
          <div key={i} {...tabs.panel(String(i))} className="pt-8">
            <h2 className="text-center text-[var(--wz-navy)]">{hl(section.heading)}</h2>
            {section.subheading ? <p className="mt-2 text-center text-[var(--wz-mute)]">{section.subheading}</p> : null}
            <div className="mt-6"><Visual cards={section.cards} /></div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              {i ? <button {...tabs.pick(String(i - 1))} data-on={undefined} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--wz-line)] px-4 py-2 text-sm font-semibold text-[var(--wz-navy)]"><ArrowLeft className="h-3.5 w-3.5" />{sections[i - 1].eyebrow}</button> : <span />}
              {i < sections.length - 1 ? <button {...tabs.pick(String(i + 1))} data-on={undefined} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--wz-blue)] px-4 py-2 text-sm font-semibold text-white">{tx("explorer.next", "Next")}: {sections[i + 1].eyebrow}<ArrowRight className="h-3.5 w-3.5" /></button> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
