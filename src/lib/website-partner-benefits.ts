import { houseStyle } from "@/src/lib/house-style";
import { ensurePartnerBenefitsTable, listPartnerBenefits } from "@/src/lib/admin-partner-benefits";
import type { PartnerBenefitRow } from "@/src/types/admin-api";

async function getWebsitePartnerBenefitsRaw(): Promise<PartnerBenefitRow[]> {
  try {
    await ensurePartnerBenefitsTable();
    return await listPartnerBenefits({ isActive: true });
  } catch (error) {
    console.error("Failed to fetch website partner benefits:", error);
    return [];
  }
}

export async function getWebsitePartnerBenefits(...args: Parameters<typeof getWebsitePartnerBenefitsRaw>) {
  return houseStyle(await getWebsitePartnerBenefitsRaw(...args));
}
