import { houseStyle } from "@/src/lib/house-style";
import { ensureHomeFaqsTable, listHomeFaqs } from "@/src/lib/admin-home-faqs";
import type { HomeFaqRow } from "@/src/types/admin-api";

async function getWebsiteHomeFaqsRaw(): Promise<HomeFaqRow[]> {
  try {
    await ensureHomeFaqsTable();
    return await listHomeFaqs({ isActive: true });
  } catch (error) {
    console.error("Failed to fetch website home faqs from DB:", error);
    return [];
  }
}

export async function getWebsiteHomeFaqs(...args: Parameters<typeof getWebsiteHomeFaqsRaw>) {
  return houseStyle(await getWebsiteHomeFaqsRaw(...args));
}
