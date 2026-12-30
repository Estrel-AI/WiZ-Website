import { houseStyle } from "@/src/lib/house-style";
import { unstable_noStore as noStore } from "next/cache";
import { readAdminCmsData } from "@/src/lib/admin-cms";

async function readWebsiteCmsDataRaw() {
  noStore();
  return readAdminCmsData();
}

export async function readWebsiteCmsData(...args: Parameters<typeof readWebsiteCmsDataRaw>) {
  return houseStyle(await readWebsiteCmsDataRaw(...args));
}
