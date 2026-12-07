import { ok, serverError } from "@/src/lib/admin-api";
import { getAllPlanCodesAsMap, getDefaultPlanCodes } from "@/src/lib/admin-plan-codes";
import { getPlanRegistrationDefaults } from "@/src/lib/admin-plans";

export async function GET() {
  try {
    const [planCodes, planCodeDefaults, planDefaults] = await Promise.all([
      getAllPlanCodesAsMap(),
      getDefaultPlanCodes(),
      getPlanRegistrationDefaults(),
    ]);

    return ok("Plan codes fetched successfully", {
      planCodes,
      // Pricing-plan defaults take precedence; plan_codes defaults are the fallback.
      defaultPlanCodes: {
        developer: planDefaults.developer ?? planCodeDefaults.developer,
        business: planDefaults.business ?? planCodeDefaults.business,
      },
    });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Unable to load plan codes.");
  }
}
