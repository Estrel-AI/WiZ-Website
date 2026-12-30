import { houseStyle } from "@/src/lib/house-style";
import { ensureOurMissionsTable, listOurMissions } from "@/src/lib/admin-our-missions";
import type { OurMissionRow } from "@/src/types/admin-api";

async function getWebsiteOurMissionsRaw(): Promise<OurMissionRow[]> {
  try {
    await ensureOurMissionsTable();
    return await listOurMissions({ isActive: true });
  } catch (error) {
    console.error("Failed to fetch website our missions from DB:", error);
    return [];
  }
}

export async function getWebsiteOurMissions(...args: Parameters<typeof getWebsiteOurMissionsRaw>) {
  return houseStyle(await getWebsiteOurMissionsRaw(...args));
}
