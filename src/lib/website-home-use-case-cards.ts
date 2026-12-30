import { houseStyle } from "@/src/lib/house-style";
import { unstable_noStore as noStore } from "next/cache";
import { listPublicHomeUseCaseCards } from "@/src/lib/admin-home-use-case-cards";

async function fetchPublicHomeUseCaseCardsRaw() {
  noStore();
  return listPublicHomeUseCaseCards();
}

export async function fetchPublicHomeUseCaseCards(...args: Parameters<typeof fetchPublicHomeUseCaseCardsRaw>) {
  return houseStyle(await fetchPublicHomeUseCaseCardsRaw(...args));
}
