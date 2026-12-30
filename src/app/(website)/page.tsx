import type { Metadata } from "next";
import LandingPage from "@/src/components/website/landing-page";
import { buildWebsiteMetadata, websiteOgImages } from "@/src/lib/website-og";
import { readPublicSetting, readPublicSolutions } from "@/src/lib/site-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildWebsiteMetadata({
  title: { absolute: "WiiZ | The Operating System for Enterprise Agentic AI" },
  description: "One orchestrated agentic AI platform for measurable business outcomes. Design, orchestrate, govern and deploy enterprise AI agents with WiiZ.",
  path: "/",
  image: websiteOgImages.home,
});

export default async function WebsiteHomePage() {
  const [content, solutions, platform] = await Promise.all([readPublicSetting("landing"), readPublicSolutions(), readPublicSetting("platform")]);
  return <LandingPage content={content} industries={solutions.industries} useCases={solutions.useCases} stack={platform.architecture.stack} />;
}
