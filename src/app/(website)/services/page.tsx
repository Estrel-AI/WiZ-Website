import { T } from "@/src/components/website/site-text";
import type { Metadata } from "next";
import { buildWebsiteMetadata, websiteOgImages } from "@/src/lib/website-og";

export const metadata: Metadata = buildWebsiteMetadata({
  title: "Services",
  description: "Explore the services and solutions available through WiiZ.",
  path: "/services",
  image: websiteOgImages.home,
});

export default function ServicesPage() {
  return (
    <main>
      <h1><T k="services.5cbd5840" d={"Services"} /></h1>
      <p><T k="services.e5e1058b" d={"List your services here."} /></p>
    </main>
  );
}
