import type { Metadata } from "next";
import { buildWebsiteMetadata, websiteOgImages } from "@/src/lib/website-og";
import SolutionsFrame from "./solutions-frame";
import { readPublicSetting, readPublicSolutions, readSetting } from "@/src/lib/site-store";
import { SOLUTION_STAGES } from "@/src/types/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildWebsiteMetadata({
  title: { absolute: "WiiZ Solutions | Agentic AI use cases by industry" },
  description: "Explore WiiZ agentic AI use cases by industry and team, read the brief and run the agents.",
  path: "/solutions",
  image: websiteOgImages.home,
});

export default async function SolutionsPage() {
  const [platform, { industries, useCases }, text] = await Promise.all([readSetting("platform"), readPublicSolutions(), readPublicSetting("text")]);
  const short = new Map(industries.map((i) => [i.name, i.shortName || i.name]));
  const cases = useCases.map((u) => ({
    id: u.id, title: u.title, team: u.dept, industry: short.get(u.industry) ?? u.industry,
    stage: SOLUTION_STAGES.find((s) => (s.statuses as readonly string[]).includes(u.status))?.key ?? SOLUTION_STAGES[SOLUTION_STAGES.length - 1].key,
  }));
  const stages = SOLUTION_STAGES.map((s) => ({ key: s.key, label: text[s.textKey] || s.label }));
  return (
    <>
      <h1 className="sr-only">WiiZ Solutions</h1>
      <SolutionsFrame sections={platform.sections.filter((s) => s.visible)} cases={cases} stages={stages} />
    </>
  );
}
