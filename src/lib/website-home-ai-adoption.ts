import { houseStyle } from "@/src/lib/house-style";
import { unstable_noStore as noStore } from "next/cache";
import { getActiveHomeAiAdoptionCards } from "@/src/lib/admin-home-ai-adoption";
import type { HomeAiAdoptionCardRow } from "@/src/types/admin-api";

async function fetchPublicHomeAiAdoptionCardsRaw(): Promise<HomeAiAdoptionCardRow[]> {
  noStore();
  try {
    return await getActiveHomeAiAdoptionCards();
  } catch (error) {
    console.error("Failed to fetch public AI adoption cards:", error);
    return [];
  }
}

export async function fetchPublicHomeAiAdoptionCards(...args: Parameters<typeof fetchPublicHomeAiAdoptionCardsRaw>) {
  return houseStyle(await fetchPublicHomeAiAdoptionCardsRaw(...args));
}
