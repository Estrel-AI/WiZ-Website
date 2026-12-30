import { houseStyle } from "@/src/lib/house-style";
import { unstable_noStore as noStore } from "next/cache";
import { getHomeUseCaseHeader } from "@/src/lib/admin-home-use-case-header";

export const defaultHomeUseCaseHeader = {
  id: 0,
  badgeText: "Use Cases",
  heading: "Leaderboard of WiiZ Built AI Agents",
  description: "Examples of AI agents built on WiiZ for real enterprise workflows.",
  buttonText: "View All Agents",
  buttonUrl: "/ai-agents",
  createdAt: "",
  updatedAt: "",
};

async function fetchPublicHomeUseCaseHeaderRaw() {
  noStore();
  return (await getHomeUseCaseHeader()) ?? defaultHomeUseCaseHeader;
}

export async function fetchPublicHomeUseCaseHeader(...args: Parameters<typeof fetchPublicHomeUseCaseHeaderRaw>) {
  return houseStyle(await fetchPublicHomeUseCaseHeaderRaw(...args));
}
