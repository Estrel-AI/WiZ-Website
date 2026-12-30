import { houseStyle } from "@/src/lib/house-style";
import { ensurePartnerPathwaysTable, listPartnerPathways } from "@/src/lib/admin-partner-pathways";
import type { PartnerPathwayRow } from "@/src/types/admin-api";

async function getWebsitePartnerPathwaysRaw(): Promise<PartnerPathwayRow[]> {
  try {
    await ensurePartnerPathwaysTable();
    return await listPartnerPathways({ isActive: true });
  } catch (error) {
    console.error("Failed to fetch website partner pathways:", error);
    return [];
  }
}

export async function getWebsitePartnerPathways(...args: Parameters<typeof getWebsitePartnerPathwaysRaw>) {
  return houseStyle(await getWebsitePartnerPathwaysRaw(...args));
}
