import { queryRows } from "@/src/lib/mysql";
import type { RowDataPacket } from "mysql2/promise";

type PlanCodeDbRow = RowDataPacket & {
  id: number;
  plan_key: string | null;
  plan_code: string | null;
  description: string | null;
  is_active: number | boolean;
  is_default_developer?: number | boolean;
  is_default_business?: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
};

export type PlanCodeRow = {
  id: number;
  planKey: string | null;
  planCode: string | null;
  description: string | null;
  isActive: boolean;
  isDefaultDeveloper: boolean;
  isDefaultBusiness: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DefaultPlanCodes = {
  developer: string | null;
  business: string | null;
};

function mapPlanCodeRow(row: PlanCodeDbRow): PlanCodeRow {
  return {
    id: row.id,
    planKey: row.plan_key,
    planCode: row.plan_code,
    description: row.description,
    isActive: Boolean(row.is_active),
    isDefaultDeveloper: Boolean(row.is_default_developer),
    isDefaultBusiness: Boolean(row.is_default_business),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : new Date(row.updated_at).toISOString(),
  };
}

export async function listPlanCodes(): Promise<PlanCodeRow[]> {
  const rows = await queryRows<PlanCodeDbRow>(
    `SELECT id, plan_key, plan_code, description, is_active, is_default_developer, is_default_business, created_at, updated_at
     FROM plan_codes
     WHERE is_active = 1
     ORDER BY plan_key ASC`,
    []
  );

  return rows.map(mapPlanCodeRow);
}

export async function getPlanCodeByKey(planKey: string): Promise<PlanCodeRow | null> {
  const rows = await queryRows<PlanCodeDbRow>(
    `SELECT id, plan_key, plan_code, description, is_active, is_default_developer, is_default_business, created_at, updated_at
     FROM plan_codes
     WHERE plan_key = ? AND is_active = 1`,
    [planKey]
  );

  return rows.length > 0 ? mapPlanCodeRow(rows[0]) : null;
}

export async function getAllPlanCodesAsMap(): Promise<Record<string, string>> {
  const rows = await queryRows<RowDataPacket>(
    `SELECT plan_key, plan_code FROM plan_codes WHERE is_active = 1`,
    []
  );

  const result: Record<string, string> = {};
  for (const row of rows) {
    if (row.plan_key && row.plan_code) {
      result[row.plan_key] = row.plan_code;
    }
  }

  return result;
}

export async function getDefaultPlanCodes(): Promise<DefaultPlanCodes> {
  const rows = await queryRows<PlanCodeDbRow>(
    `SELECT plan_code, is_default_developer, is_default_business
     FROM plan_codes
     WHERE is_active = 1 AND (is_default_developer = 1 OR is_default_business = 1)`,
    []
  );

  const defaults: DefaultPlanCodes = { developer: null, business: null };

  for (const row of rows) {
    if (!row.plan_code) continue;
    if (row.is_default_developer && !defaults.developer) {
      defaults.developer = row.plan_code;
    }
    if (row.is_default_business && !defaults.business) {
      defaults.business = row.plan_code;
    }
  }

  return defaults;
}
