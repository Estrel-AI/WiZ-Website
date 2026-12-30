import { houseStyle } from "@/src/lib/house-style";
import { unstable_noStore as noStore } from "next/cache";
import { getHomeFeatureHeader } from "@/src/lib/admin-home-feature-header";

export const defaultHomeFeatureHeader = {
  id: 0,
  heading: "Everything you need to move from prototype to production",
  description: "WiiZ brings together the core capabilities required to Orchestrate enterprise AI agents at scale.",
  createdAt: "",
  updatedAt: "",
};

async function fetchPublicHomeFeatureHeaderRaw() {
  noStore();
  return (await getHomeFeatureHeader()) ?? defaultHomeFeatureHeader;
}

export async function fetchPublicHomeFeatureHeader(...args: Parameters<typeof fetchPublicHomeFeatureHeaderRaw>) {
  return houseStyle(await fetchPublicHomeFeatureHeaderRaw(...args));
}
