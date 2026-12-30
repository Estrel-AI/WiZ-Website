import { houseStyle } from "@/src/lib/house-style";
import { unstable_noStore as noStore } from "next/cache";
import { getHeroSection } from "@/src/lib/admin-hero-section";

async function fetchPublicHeroSectionRaw() {
  noStore();
  return getHeroSection();
}

export async function fetchPublicHeroSection(...args: Parameters<typeof fetchPublicHeroSectionRaw>) {
  return houseStyle(await fetchPublicHeroSectionRaw(...args));
}
