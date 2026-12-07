import { PAYMENTS_API_BASE_URL, buildPublicApiUrl } from "@/src/config/public-env";

export type PaymentPlan = {
  plan_code: string;
  name: string;
  status: string;
  trial_period: number;
  recurring_price: number;
  price: number;
  interval: number;
  interval_unit: string;
  actual_cost: number;
  promotional_cost: number;
  credits: string;
  annual_billing: string | null;
};

export type PaymentAddon = {
  addon_code: string;
  name: string;
  status: string;
  type: string;
  price: number;
  actual_cost: number;
  promotional_cost: number;
  credits: string;
  runs: number;
};

export async function getPlans(planCode?: string): Promise<{
  code: number; message: string; plans: PaymentPlan[]; addons_packs: PaymentAddon[];
}> {
  const res = await fetch(buildPublicApiUrl(PAYMENTS_API_BASE_URL, "/plans/getSubscriptionPlans"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(planCode ? { plan_code: planCode } : {}),
  });
  return res.json();
}

export async function registerCustomer(payload: {
  first_name?: string; last_name?: string; official_email?: string; email?: string;
  contact_number?: string; phone?: string; sub_type?: "business" | "individual";
  organisation_name?: string; company_name?: string; preferred_system_username?: string;
  organisation_address?: string; tax_id?: string; place_of_contact?: string;
}): Promise<{
  code: number; message: string; customer?: { customer_id: string; id: string; sub_type: string };
}> {
  const res = await fetch(buildPublicApiUrl(PAYMENTS_API_BASE_URL, "/customers"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function getSubscriptions(customer_id: string): Promise<{
  code: number; message: string; active_subscription?: unknown; active_plan?: unknown; subscriptions?: unknown[];
}> {
  const res = await fetch(buildPublicApiUrl(PAYMENTS_API_BASE_URL, "/subscriptions/getSubscriptions"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customer_id }),
  });
  return res.json();
}
