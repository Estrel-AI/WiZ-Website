import { houseStyle } from "@/src/lib/house-style";
import { ensureAboutTeamMembersTable, listAboutTeamMembers } from "@/src/lib/admin-about-team";
import type { AboutTeamCategory, AboutTeamMemberRow } from "@/src/types/admin-api";

async function getWebsiteAboutTeamMembersRaw(
  category: AboutTeamCategory,
): Promise<AboutTeamMemberRow[]> {
  try {
    await ensureAboutTeamMembersTable();
    return await listAboutTeamMembers({ category, isActive: true });
  } catch (error) {
    console.error(`Failed to fetch website ${category} team members:`, error);
    return [];
  }
}

export async function getWebsiteAboutTeamMembers(...args: Parameters<typeof getWebsiteAboutTeamMembersRaw>) {
  return houseStyle(await getWebsiteAboutTeamMembersRaw(...args));
}
