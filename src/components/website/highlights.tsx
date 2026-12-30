"use client";

import Link from "next/link";
import { ArrowRight, Factory, Landmark, Building2, HeartPulse, Building } from "lucide-react";
import { useSiteText } from "@/src/components/website/site-text";
import { useTabs } from "@/src/components/website/use-tabs";

export type Highlight = {
  name: string; eyebrow: string; heading: string; text: string; points: string[];
  link: { label: string; href: string }; count: number; countLabel: string;
  cases: { id: string; dept: string; title: string; status: string; live: boolean }[];
};

const icons = [Landmark, Factory, Building2, HeartPulse, Building];

/** Industry tiles: three across, then two; on a phone, one at a time behind a switcher. */
export default function Highlights({ items }: { items: Highlight[] }) {
  const tabs = useTabs();
  const tx = useSiteText();
  const nameOf = (item: Highlight, i: number) => tx(`highlights.name${i + 1}`, item.name);
  return (
    <div data-tabs="" className="mt-8">
      <div className="mb-4 flex flex-wrap justify-center gap-2 lg:hidden">
        {items.map((item, i) => {
          const Icon = icons[i % icons.length];
          return (
            <button key={item.name} {...tabs.pick(String(i))} className="flex w-[calc(33.333%-6px)] cursor-pointer flex-col items-center gap-1 rounded-xl border border-[var(--wz-line)] bg-white px-1 py-2.5 text-center text-xs font-bold leading-tight text-[var(--wz-navy)] data-[on=true]:border-[var(--wz-navy)] data-[on=true]:bg-[var(--wz-navy)] data-[on=true]:text-white">
              <Icon className="h-5 w-5" />{nameOf(item, i)}
            </button>
          );
        })}
      </div>
      <div className="grid gap-5 lg:grid-cols-6">
        {items.map((item, i) => {
          const Icon = icons[i % icons.length];
          return (
            <article key={item.name} {...tabs.panel(String(i))} className={`flex min-w-0 flex-col overflow-hidden wz-frost rounded-3xl lg:!flex ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
              <header className="relative overflow-hidden bg-[var(--wz-navy)] p-6 text-white">
                <Icon className="absolute -right-4 -top-4 h-28 w-28 opacity-10" aria-hidden />
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10"><Icon className="h-6 w-6" aria-hidden /></span>
                <p className="mt-4 text-xs font-bold capitalize tracking-[0.16em] opacity-70">{item.eyebrow}</p>
                <h3 className="mt-1 text-lg font-bold leading-snug text-white lg:min-h-[3.2rem]">{item.heading}</h3>
                <p className="mt-3 flex items-baseline gap-2"><span className="wz-grad-text text-4xl font-extrabold">{item.count}</span><span className="text-xs font-semibold opacity-80">{item.countLabel}</span></p>
              </header>
              <div className="flex flex-1 flex-col gap-4 p-5">
                {item.text ? <p className="text-sm leading-relaxed text-[var(--wz-mute)]">{item.text}</p> : null}
                <ul className="flex flex-wrap content-start gap-1.5">
                  {item.points.map((point) => <li key={point} className="rounded-full bg-[var(--wz-tint)] px-3 py-1 text-xs font-semibold text-[var(--wz-blue)]">{point}</li>)}
                </ul>
                <ul className="flex flex-1 flex-col justify-end divide-y divide-[var(--wz-line)] border-t border-[var(--wz-line)]">
                  {item.cases.map((u) => (
                    <li key={u.id}>
                      <Link href={`/solutions#uc-${u.id}`} className="group flex items-center gap-3 py-3">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${u.live ? "bg-[#12a26a]" : "bg-[var(--wz-blue-light)]"}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold leading-snug text-[var(--wz-navy)]">{u.title}</span>
                          <span className="block text-xs text-[var(--wz-mute)]">{u.dept} · {u.status}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[var(--wz-blue2)] transition group-hover:translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
                {item.link.label ? <Link href={item.link.href || "/solutions"} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--wz-blue)] px-4 py-2 text-sm font-semibold text-white">{item.link.label}<ArrowRight className="h-3.5 w-3.5" /></Link> : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
