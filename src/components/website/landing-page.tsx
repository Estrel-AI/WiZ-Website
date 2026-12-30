import HeroCore from "@/src/components/website/hero-core";
import RoiCalculator from "@/src/components/website/roi-calculator";
import { hl } from "@/src/components/website/hl";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import Highlights from "@/src/components/website/highlights";
import Achievements from "@/src/components/website/achievements";
import Engine from "@/src/components/website/engine";
import CaseStudies from "@/src/components/website/case-studies";
import { SOLUTION_STAGES, SOLUTION_STATUSES } from "@/src/types/site";
import { industrySlug } from "@/src/lib/solutions-slug";
import type { ArchitectureStack, LandingContent, LinkItem, SolutionIndustry, SolutionUseCase } from "@/src/types/site";

const wrap = "container mx-auto px-4 sm:px-6 lg:px-8";
const card = "rounded-2xl border border-[var(--wz-line)] bg-white shadow-[0_1px_2px_rgba(14,30,69,0.04),0_8px_24px_rgba(14,30,69,0.06)]";
const eyebrow = "wz-eyebrow text-xs font-bold capitalize tracking-[0.08em]";
const h2 = "mt-2 text-2xl font-bold tracking-tight text-[var(--wz-navy)] md:text-4xl";

function Button({ link, kind = "solid", track = "" }: { link: LinkItem; kind?: "solid" | "line" | "text"; track?: string }) {
  if (!link.label || !link.href) return null;
  const style = {
    solid: "rounded-full bg-[var(--wz-navy)] px-4 py-2 text-white hover:bg-[var(--wz-blue)]",
    line: "rounded-full border border-[var(--wz-line)] bg-white px-4 py-2 text-[var(--wz-navy)] hover:border-[var(--wz-blue2)]",
    text: "text-[var(--wz-blue)] hover:underline",
  }[kind];
  return (
    <Link href={link.href} className={`inline-flex items-center gap-1.5 text-sm font-semibold transition ${style} ${track}`}>
      {link.label}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

type Props = { content: LandingContent; industries: SolutionIndustry[]; useCases: SolutionUseCase[]; stack: ArchitectureStack };

export default function LandingPage({ content, industries, useCases, stack }: Props) {
  const count = (statuses: string[]) => useCases.filter((u) => statuses.includes(u.status)).length;
  const outcomes = useCases.filter((u) => u.featured).sort((a, b) => Number(Boolean(b.featured!.value)) - Number(Boolean(a.featured!.value)));
  const news = content.achievements.items.filter((item) => item.visible && item.title);
  const groupNames = ["Banking & Credit Unions", "Manufacturing", "Government & Public Sector", "Healthcare & Life Sciences", "Real Estate & Facilities"];
  const others = industries.filter((i) => !groupNames.includes(i.name));
  const inIndustry = (name: string) => useCases.filter((u) => u.industry === name);
  const rank = ["Production", "POC delivered", "POC in progress", "Demo ready", "Proposal / pitched", "Solution designed", "Catalogue"];
  const top = (name: string) => inIndustry(name).filter((u) => u.dept && u.dept !== "Not specified" && !/to confirm/i.test(u.title)).sort((a, b) => Number(Boolean(b.flow)) - Number(Boolean(a.flow)) || rank.indexOf(a.status) - rank.indexOf(b.status)).slice(0, 3);

  // Pilot work shows as one group: visitors do not see which pilots are delivered, running or proposed.
  const stageLabel = (status: string) => {
    const stage = SOLUTION_STAGES.find((s) => (s.statuses as readonly string[]).includes(status));
    if (stage?.key === "dep") return stage.label;
    return [stage?.label, SOLUTION_STATUSES.find((s) => s.value === status)?.label].filter(Boolean).join(" · ");
  };

  const highlights = [content.banking, content.manufacturing, content.government, content.healthcare, content.realEstate].map((block, i) => ({
    name: ["Banking & Credit Unions", "Manufacturing", "Government", "Healthcare", "Real Estate"][i],
    eyebrow: block.eyebrow, heading: block.heading, text: block.text, points: block.points, link: block.link,
    count: inIndustry(groupNames[i]).length, countLabel: content.stats.useCasesLabel,
    cases: top(groupNames[i]).map((u) => ({ id: u.id, dept: u.dept, title: u.title, live: u.status === "Production", status: stageLabel(u.status) })),
  }));

  const sections: Record<string, React.ReactNode> = {
    hero: (
      <section className="wz-homehero">
        <div className={`${wrap} grid items-center gap-4 lg:grid-cols-[1.08fr_1fr] lg:items-stretch lg:gap-6`}>
          <div className="text-center lg:self-center lg:text-left">
            {content.hero.eyebrow && <p className="wz-banner-kicker">{content.hero.eyebrow}</p>}
            <h1 className="wz-banner-title font-extrabold tracking-tight text-[var(--wz-navy)]">
              <span>{content.hero.heading}</span> <span className="wz-grad-text">{content.hero.highlight}</span>
            </h1>
            <span className="wz-banner-bar" aria-hidden="true" />
            <p className="wz-herosub mx-auto max-w-xl leading-relaxed text-[var(--wz-mute)] lg:mx-0">{content.hero.subheading}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <Button track="hero-cta" link={content.hero.primaryButton} />
              <Button track="hero-cta" link={content.hero.secondaryButton} kind="line" />
              <Button track="hero-cta" link={content.hero.tertiaryButton} kind="text" />
            </div>
          </div>
          <div className="wz-hflow-fit"><HeroCore /></div>
        </div>
      </section>
    ),
    stats: (
      <section className="pb-4">
        <dl className={`${wrap} grid max-w-5xl grid-cols-2 gap-3 md:grid-cols-4`}>
          {[
            [useCases.length, content.stats.useCasesLabel],
            [industries.length, content.stats.industriesLabel],
            [count(["Production"]), content.stats.liveLabel],
            [count(["POC delivered", "POC in progress"]), content.stats.pilotsLabel],
          ].map(([value, label]) => (
            <div key={String(label)} className={`${card} flex flex-col-reverse p-5 text-center`}>
              <dt className="text-xs font-medium text-[var(--wz-mute)]">{label}</dt>
              <dd className="wz-grad-text text-3xl font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    ),
    achievements: news.length ? (
      <section className="py-7 md:py-9">
        <div className={wrap}>
          <p className={eyebrow}>{content.achievements.eyebrow}</p>
          <h2 className={h2}>{hl(content.achievements.heading)}</h2>
          {content.achievements.subheading ? <p className="mt-3 max-w-2xl text-[var(--wz-mute)]">{content.achievements.subheading}</p> : null}
          <Achievements items={news} layout={content.achievements.layout} />
        </div>
      </section>
    ) : null,
    outcomes: outcomes.length ? (
      <section className="wz-night py-9 md:py-12">
        <div className={wrap}>
          <p className={eyebrow}>{content.outcomes.eyebrow}</p>
          <h2 className={h2}>{hl(content.outcomes.heading)}</h2>
          {content.outcomes.subheading ? <p className="mt-3 max-w-2xl text-[var(--wz-mute)]">{content.outcomes.subheading}</p> : null}
          <CaseStudies items={outcomes} action={content.outcomes.action} />
          <p className="mt-4 text-xs text-[var(--wz-mute)]">{content.outcomes.note}</p>
        </div>
      </section>
    ) : null,
    roi: (
      <section className="bg-white py-7 md:py-9">
        <div className={wrap}><RoiCalculator compact /></div>
      </section>
    ),
    journey: (
      <section className="bg-[var(--wz-soft)] py-7">
        <div className={wrap}>
          <h3 className="text-center text-[var(--wz-navy)]">{content.journey.heading}</h3>
          <ol className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {content.journey.steps.map((step, index) => (
              <li key={`${step}-${index}`} className="flex items-center gap-2">
                <span className={`rounded-full border px-4 py-2 text-sm font-semibold ${index === content.journey.steps.length - 1 ? "wz-grad-bg border-transparent text-white" : "border-[var(--wz-line)] bg-white text-[var(--wz-navy)]"}`}>{step}</span>
                {index < content.journey.steps.length - 1 ? <ChevronRight className="h-4 w-4 text-[var(--wz-blue-light)]" /> : null}
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    engine: (
      <section className="wz-engine py-8 md:py-10">
        <div className={wrap}>
          <Engine
            engine={content.engine}
            stack={stack}
            head={
              <div className="mx-auto max-w-5xl text-center">
                <p className={eyebrow}>{content.engine.eyebrow}</p>
                <h2 className={h2}>{hl(content.engine.heading)}</h2>
                {content.engine.subheading ? <p className="mt-2 text-[var(--wz-mute)]">{content.engine.subheading}</p> : null}
              </div>
            }
          />
          {content.engine.link.label ? <p className="mt-6 text-center"><Button link={content.engine.link} kind="text" /></p> : null}
        </div>
      </section>
    ),
    adoption: (
      <section className="bg-[var(--wz-soft)] py-7 md:py-9">
        <div className={wrap}>
          <div className="mx-auto max-w-3xl text-center">
            <p className={eyebrow}>{content.adoption.eyebrow}</p>
            <h2 className={h2}>{hl(content.adoption.heading)}</h2>
            {content.adoption.subheading ? <p className="mt-3 text-[var(--wz-mute)]">{content.adoption.subheading}</p> : null}
          </div>
          <ol className="mt-6 grid gap-5 md:grid-cols-3">
            {content.adoption.stages.filter((stage) => stage.visible).map((stage, index) => (
              <li key={`${stage.title}-${index}`} className={`${card} flex flex-col overflow-hidden`}>
                {stage.picture ? <img src={stage.picture} alt="" className="aspect-[3/2] w-full object-cover" /> : <div className="wz-grad-bg aspect-[3/2]" />}
                <div className="flex flex-1 flex-col p-6">
                  <p className={eyebrow}>{index + 1}. {stage.tag}</p>
                  <h3 className="mt-2 text-xl font-bold text-[var(--wz-navy)]">{stage.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-[var(--wz-mute)]">{stage.text}</p>
                  <p className="mt-4 border-t border-[var(--wz-line)] pt-4 text-sm font-semibold text-[var(--wz-navy)]">{stage.help}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    bfs: (
      <section className="wz-night py-9 md:py-12">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>{hl(content.highlightsHeading)}</h2>
          <Highlights items={highlights} />
        </div>
      </section>
    ),
    industries: (
      <section className="pb-7 md:pb-9">
        <div className={wrap}>
          <h2 className={h2}>{hl(content.industries.heading)}</h2>
          {content.industries.subheading ? <p className="mt-3 text-[var(--wz-mute)]">{content.industries.subheading}</p> : null}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((item) => (
              <Link key={item.name} href={`/solutions#industry-${industrySlug(item.shortName || item.name)}`} className={`${card} flex items-center justify-between gap-3 px-5 py-4 transition hover:border-[var(--wz-blue-light)]`}>
                <span className="font-semibold text-[var(--wz-navy)]">{item.shortName || item.name}</span>
                <span className="text-xs text-[var(--wz-mute)]">{inIndustry(item.name).length}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),
    cta: (
      <section className="pb-16">
        <div className={wrap}>
          <div className="rounded-3xl bg-[var(--wz-navy)] px-6 py-12 text-center text-white">
            <h2 className="text-2xl font-bold md:text-3xl">{hl(content.cta.heading)}</h2>
            {content.cta.text ? <p className="mx-auto mt-3 max-w-2xl text-white/70">{content.cta.text}</p> : null}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
              <Button link={content.cta.primaryButton} kind="line" />
              {content.cta.secondaryButton.label ? <Link href={content.cta.secondaryButton.href} className="text-sm font-semibold text-white hover:underline">{content.cta.secondaryButton.label}</Link> : null}
            </div>
          </div>
        </div>
      </section>
    ),
  };

  // Content saved before the adoption section existed still gets it, after the engine.
  const order = [...content.sectionOrder];
  if (!order.some((s) => s.key === "roi")) order.splice(order.findIndex((s) => s.key === "outcomes") + 1, 0, { key: "roi", visible: true });
  if (!order.some((s) => s.key === "adoption")) order.splice(order.findIndex((s) => s.key === "engine") + 1, 0, { key: "adoption", visible: true });

  return (
    <main className="wz-home bg-white font-sans">
      {order.filter((s) => s.visible).map((s) => (
        <div key={s.key}>{sections[s.key]}</div>
      ))}
    </main>
  );
}
