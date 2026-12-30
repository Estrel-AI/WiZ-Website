import { houseStyle } from "@/src/lib/house-style";
import {
  ensurePageSectionsTable,
  getDefaultPageSectionKeys,
  getFallbackPageSectionKeys,
  listPageSectionKeys,
} from "@/src/lib/admin-page-sections";

async function getWebsitePageSectionKeysRaw(pageKey: string): Promise<string[]> {
  try {
    await ensurePageSectionsTable();
    const keys = await listPageSectionKeys(pageKey);
    return keys.length > 0 ? keys : getDefaultPageSectionKeys(pageKey);
  } catch (error) {
    console.error(`Failed to fetch website page section order for "${pageKey}":`, error);
    return getFallbackPageSectionKeys(pageKey);
  }
}
export async function getWebsitePageSectionKeys(...args: Parameters<typeof getWebsitePageSectionKeysRaw>) {
  return houseStyle(await getWebsitePageSectionKeysRaw(...args));
}
