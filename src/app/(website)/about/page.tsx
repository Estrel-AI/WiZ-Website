import PageHero from "@/src/components/website/page-hero";
import { T } from "@/src/components/website/site-text";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { applyAboutContent } from "@/src/lib/about-content";
import { readSetting } from "@/src/lib/site-store";
import { fetchPublicSectionHeader } from "@/src/lib/website-section-headers";
import { getWebsiteOurMissions } from "@/src/lib/website-our-missions";
import { getWebsiteAboutTeamMembers } from "@/src/lib/website-about-team";
import { getWebsitePageSectionKeys } from "@/src/lib/website-page-sections";
import { buildWebsiteMetadata, websiteOgImages } from "@/src/lib/website-og";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildWebsiteMetadata({
  title: { absolute: "About WiiZ – Enterprise Agentic AI Platform & Company Vision" },
  description: "Discover the story behind WiiZ and the Team.",
  path: "/about",
  image: websiteOgImages.about,
});

export default async function AboutPage() {
  // readSetting makes sure the site tables exist before the one-time update.
  await readSetting("brand").then(applyAboutContent).catch(() => undefined);
  const [visionHeader, missions, leadershipTeam, keyProductTeam, sectionOrder] = await Promise.all([
    fetchPublicSectionHeader("VISION").catch(() => null),
    getWebsiteOurMissions().catch(() => []),
    getWebsiteAboutTeamMembers("LEADERSHIP").catch(() => []),
    getWebsiteAboutTeamMembers("PRODUCT").catch(() => []),
    getWebsitePageSectionKeys("ABOUT").catch(() => ["VISION", "MISSIONS", "LEADERSHIP", "PRODUCT"]),
  ]);

  // The Mission picture shows only when one has been uploaded in the CMS.
  const uploaded = visionHeader?.buttonUrl?.trim() || "";
  const customImage = uploaded && !uploaded.includes("/dummy_image/") ? uploaded : null;


  const sectionsByKey: Record<string, ReactNode> = {
    VISION: (
      <PageHero
        center
        tall
        eyebrow={visionHeader?.badgeText}
        title={visionHeader?.heading || "The Enterprise AI Workforce Needs an Operating System"}
        text={visionHeader?.description}
      />
    ),
    MISSIONS: (
      <section className="bg-[var(--wz-soft)] px-4 py-8 md:py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-[var(--wz-navy)]"><T k="about.e36a913a" d={"Our Mission"} hl /></h2>
          {missions.length > 0 ? (
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {missions.map((item, index) => (
                <li key={item.id} className="rounded-2xl border border-[var(--wz-line)] border-t-4 border-t-[var(--wz-blue)] bg-white p-5">
                  <span className="text-2xl font-extrabold text-[var(--wz-blue)]">{String(index + 1).padStart(2, "0")}</span>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--wz-navy)]">{item.content}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-6 text-center italic text-[var(--wz-mute)]"><T k="about.d4a35650" d={"No mission points configured yet."} /></p>
          )}
          {customImage ? <img src={customImage} alt="" className="mx-auto mt-6 w-full max-w-3xl rounded-2xl border border-[var(--wz-line)]" /> : null}
        </div>
      </section>
    ),
    LEADERSHIP: (
      <section className="bg-white px-4 py-8 md:py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 text-center text-[var(--wz-navy)]"><T k="about.b847b3ae" d={"Leadership Team"} hl /></h2>
          {leadershipTeam.length > 0 ? (
            <ul className="flex flex-wrap justify-center gap-3">
              {leadershipTeam.map((member) => (
                <li key={member.id} className="flex w-[calc(50%-6px)] flex-col items-center rounded-2xl border border-[var(--wz-line)] bg-white p-4 text-center transition hover:border-[var(--wz-blue)] sm:w-[calc(33.333%-8px)] lg:w-[calc(20%-10px)]">
                  {member.image ? (
                    <img src={member.image} alt={member.name} width={112} height={112} className="h-24 w-24 rounded-full bg-[var(--wz-tint)] object-cover object-top md:h-28 md:w-28" />
                  ) : (
                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--wz-navy)] text-xl font-bold text-white md:h-28 md:w-28">{member.name.substring(0, 2).toUpperCase()}</span>
                  )}
                  <h3 className="mt-3 text-[var(--wz-navy)]">{member.name}</h3>
                  {member.designation ? <p className="mt-1 text-xs leading-snug text-[var(--wz-mute)]">{member.designation}</p> : null}
                  {member.linkedinUrl ? (
                    <a href={member.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} LinkedIn profile`} className="mt-auto pt-2 text-xs font-semibold text-[var(--wz-blue)] hover:underline">LinkedIn ↗</a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center italic text-[var(--wz-mute)]"><T k="about.1913ecaf" d={"No leadership team members configured yet."} /></p>
          )}
        </div>
      </section>
    ),
    PRODUCT: (
      <section className="bg-[var(--wz-soft)] px-4 py-8 md:py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 text-center text-[var(--wz-navy)]"><T k="about.e4c982f0" d={"Key Product Team"} hl /></h2>
          {keyProductTeam.length > 0 ? (
            <ul className="flex flex-wrap justify-center gap-3">
              {keyProductTeam.map((member) => (
                <li key={member.id} className="flex w-[calc(50%-6px)] flex-col items-center rounded-2xl border border-[var(--wz-line)] bg-white p-4 text-center transition hover:border-[var(--wz-blue)] sm:w-[calc(33.333%-8px)] lg:w-[calc(20%-10px)]">
                  {member.image ? (
                    <img src={member.image} alt={member.name} width={112} height={112} className="h-24 w-24 rounded-full bg-[var(--wz-tint)] object-cover object-top md:h-28 md:w-28" />
                  ) : (
                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--wz-navy)] text-xl font-bold text-white md:h-28 md:w-28">{member.name.substring(0, 2).toUpperCase()}</span>
                  )}
                  <h3 className="mt-3 text-[var(--wz-navy)]">{member.name}</h3>
                  {member.designation ? <p className="mt-1 text-xs leading-snug text-[var(--wz-mute)]">{member.designation}</p> : null}
                  {member.linkedinUrl ? (
                    <a href={member.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} LinkedIn profile`} className="mt-auto pt-2 text-xs font-semibold text-[var(--wz-blue)] hover:underline">LinkedIn ↗</a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center italic text-[var(--wz-mute)]"><T k="about.0d5d0cac" d={"No product team members configured yet."} /></p>
          )}
        </div>
      </section>
    ),
  };

  return <main>{sectionOrder.map((key) => <div key={key}>{sectionsByKey[key] ?? null}</div>)}</main>;
}