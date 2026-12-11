import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { sanitizeNullablePlainText, sanitizePlainText } from "@/src/lib/input-sanitization";
import { getMysqlPool, queryRows } from "@/src/lib/mysql";
import { parsePlanFeatures, serializePlanFeatures } from "@/src/lib/plan-features";
import type { ListData, PlanListPayload, PlanRow, PlanUpsertPayload, PricingCardType } from "@/src/types/admin-api";

type PlanDbRow = RowDataPacket & {
  id: number;
  card_type: PricingCardType | null;
  monthly_plan_code: string | null;
  annual_plan_code: string | null;
  display_order: number | null;
  plan_code: string | null;
  short_description: string | null;
  // JSON array of strings. A native MySQL JSON column arrives already parsed;
  // LONGTEXT/MariaDB arrives as a string; legacy rows may still be HTML.
  highlighted_features: string | string[] | null;
  features: string | string[] | null;
  hide: number | boolean;
  is_active: number | boolean;
  is_developer: number | boolean;
  is_business: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
};

function toIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapPlanRow(row: PlanDbRow): PlanRow {
  return {
    id: row.id,
    cardType: (row.card_type as PricingCardType) || (row.is_business ? "business" : "developer"),
    monthlyPlanCode: row.monthly_plan_code ? sanitizePlainText(row.monthly_plan_code) : row.plan_code ? sanitizePlainText(row.plan_code) : null,
    annualPlanCode: row.annual_plan_code ? sanitizePlainText(row.annual_plan_code) : null,
    displayOrder: typeof row.display_order === "number" ? row.display_order : 0,
    planCode: row.plan_code ? sanitizePlainText(row.plan_code) : null,
    shortDescription: sanitizeNullablePlainText(row.short_description),
    highlightedFeatures: parsePlanFeatures(row.highlighted_features),
    features: parsePlanFeatures(row.features),
    show: !Boolean(row.hide),
    isActive: Boolean(row.is_active),
    isDeveloper: Boolean(row.is_developer),
    isBusiness: Boolean(row.is_business),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function normalizePlanCode(value: string | null | undefined) {
  const planCode = value?.trim() ?? "";
  return planCode || null;
}

export async function getPlanRegistrationDefaults(): Promise<{ developer: string | null; business: string | null }> {
  const rows = await queryRows<PlanDbRow>(
    `SELECT plan_code, is_developer, is_business
     FROM plans
     WHERE is_active = 1 AND (is_developer = 1 OR is_business = 1)`,
    [],
  );

  const defaults = { developer: null as string | null, business: null as string | null };
  for (const row of rows) {
    if (!row.plan_code) continue;
    if (row.is_developer && !defaults.developer) defaults.developer = row.plan_code;
    if (row.is_business && !defaults.business) defaults.business = row.plan_code;
  }
  return defaults;
}

export async function listPlans(payload: PlanListPayload): Promise<ListData<PlanRow>> {
  const conditions = ["is_active = 1"];
  const params: Array<string | number> = [];

  if (typeof payload.hide === "boolean") {
    conditions.push("hide = ?");
    params.push(payload.hide ? 1 : 0);
  }

  const search = payload.search?.trim();
  if (search) {
    const like = `%${search}%`;
    // CAST keeps LIKE working when the feature columns are a native JSON type.
    conditions.push(
      "(plan_code LIKE ? OR short_description LIKE ? OR CAST(highlighted_features AS CHAR) LIKE ? OR CAST(features AS CHAR) LIKE ?)",
    );
    params.push(like, like, like, like);
  }

  const whereSql = conditions.join(" AND ");

  const rows = await queryRows<PlanDbRow>(
    `SELECT id, card_type, monthly_plan_code, annual_plan_code, display_order, plan_code, short_description, highlighted_features, features, hide, is_active, is_developer, is_business, created_at, updated_at
     FROM plans
     WHERE ${whereSql}
     ORDER BY display_order ASC, created_at DESC`,
    params,
  );

  return {
    result: rows.map(mapPlanRow),
    count: rows.length,
  };
}

export async function getPlanById(id: number) {
  const rows = await queryRows<PlanDbRow>(
    `SELECT id, card_type, monthly_plan_code, annual_plan_code, display_order, plan_code, short_description, highlighted_features, features, hide, is_active, is_developer, is_business, created_at, updated_at
     FROM plans
     WHERE id = ? AND is_active = 1`,
    [id],
  );

  const row = rows[0];
  return row ? mapPlanRow(row) : null;
}

export async function upsertPlan(payload: PlanUpsertPayload) {
  const connection = await getMysqlPool().getConnection();

  try {
    await connection.beginTransaction();

    const cardType = payload.cardType || (payload.isBusiness ? "business" : "developer");
    const monthlyPlanCode = normalizePlanCode(payload.monthlyPlanCode ?? payload.planCode);
    const annualPlanCode = normalizePlanCode(payload.annualPlanCode);
    const displayOrder = typeof payload.displayOrder === "number" ? payload.displayOrder : 0;
    const shortDescription = sanitizeNullablePlainText(payload.shortDescription);
    const highlightedFeatures = serializePlanFeatures(payload.highlightedFeatures);
    const features = serializePlanFeatures(payload.features);
    const hide = payload.show ? 0 : 1;
    const isDeveloper = payload.isDeveloper === true || cardType === "developer";
    const isBusiness = payload.isBusiness === true || cardType === "business";
    const requestedId = Number(payload.id ?? 0);
    const planCode = monthlyPlanCode || annualPlanCode || "";

    // Duplicate checks only compare ACTIVE plans. Soft-deleted cards
    // (is_active = 0) keep their plan_code and must not block a new save.
    // Cards without a plan code (e.g. enterprise_custom) are exempt.
    if (planCode) {
      const [duplicateRows] = await connection.query<PlanDbRow[]>(
        `SELECT id FROM plans WHERE plan_code = ? AND id <> ? AND is_active = 1`,
        [planCode, requestedId],
      );

      if (duplicateRows[0]) {
        throw new Error("This plan code is already used by an active plan.");
      }
    }

    if (!hide) {
      const [visibleDupes] = await connection.query<PlanDbRow[]>(
        `SELECT id FROM plans WHERE card_type = ? AND hide = 0 AND id <> ? AND is_active = 1 LIMIT 1`,
        [cardType, requestedId],
      );

      if (visibleDupes[0]) {
        throw new Error(`Another visible ${cardType} card already exists. Hide it before showing this one.`);
      }
    }

    if (isDeveloper) {
      await connection.execute<ResultSetHeader>(
        `UPDATE plans SET is_developer = 0, updated_at = CURRENT_TIMESTAMP
         WHERE is_developer = 1 AND id <> ? AND is_active = 1`,
        [requestedId],
      );
    }
    if (isBusiness) {
      await connection.execute<ResultSetHeader>(
        `UPDATE plans SET is_business = 0, updated_at = CURRENT_TIMESTAMP
         WHERE is_business = 1 AND id <> ? AND is_active = 1`,
        [requestedId],
      );
    }

    if (requestedId > 0) {
      const [existingRows] = await connection.query<PlanDbRow[]>(
        `SELECT id FROM plans WHERE id = ? AND is_active = 1`,
        [requestedId],
      );

      if (!existingRows[0]) {
        throw new Error("Plan not found.");
      }

      await connection.execute<ResultSetHeader>(
        `UPDATE plans
         SET card_type = ?, monthly_plan_code = ?, annual_plan_code = ?, display_order = ?, plan_code = ?, short_description = ?, highlighted_features = ?, features = ?, hide = ?,
             is_developer = ?, is_business = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [cardType, monthlyPlanCode, annualPlanCode, displayOrder, planCode, shortDescription, highlightedFeatures, features, hide, isDeveloper ? 1 : 0, isBusiness ? 1 : 0, requestedId],
      );

      await connection.commit();
      return { id: requestedId, action: "updated" as const };
    }

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO plans (card_type, monthly_plan_code, annual_plan_code, display_order, plan_code, short_description, highlighted_features, features, hide, is_active, is_developer, is_business, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [cardType, monthlyPlanCode, annualPlanCode, displayOrder, planCode, shortDescription, highlightedFeatures, features, hide, isDeveloper ? 1 : 0, isBusiness ? 1 : 0],
    );

    await connection.commit();
    return { id: Number(result.insertId), action: "created" as const };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deletePlan(id: number) {
  const result = await getMysqlPool().execute<ResultSetHeader>(
    `UPDATE plans
     SET is_active = 0, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND is_active = 1`,
    [id],
  );

  return result[0].affectedRows > 0;
}

export async function updatePlanVisibility(id: number, show: boolean) {
  if (show) {
    const rows = await queryRows<PlanDbRow[]>(
      `SELECT card_type FROM plans WHERE id = ? AND is_active = 1`,
      [id],
    );
    const cardType = rows[0]?.card_type;

    if (cardType) {
      const dupes = await queryRows<PlanDbRow>(
        `SELECT id FROM plans WHERE card_type = ? AND hide = 0 AND id <> ? AND is_active = 1 LIMIT 1`,
        [cardType, id],
      );

      if (dupes[0]) {
        throw new Error(`Another visible ${cardType} card already exists. Hide it before showing this one.`);
      }
    }
  }

  const result = await getMysqlPool().execute<ResultSetHeader>(
    `UPDATE plans
     SET hide = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND is_active = 1`,
    [show ? 0 : 1, id],
  );

  return result[0].affectedRows > 0;
}
