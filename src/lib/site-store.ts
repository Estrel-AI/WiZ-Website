import { houseStyle } from "@/src/lib/house-style";
import type { RowDataPacket } from "mysql2/promise";
import { unstable_noStore as noStore } from "next/cache";
import { getMysqlPool, queryRows } from "@/src/lib/mysql";
import { DEFAULT_BRAND, DEFAULT_CONNECTORS, DEFAULT_PLATFORM, DEFAULT_LANDING } from "@/src/data/site-defaults";
import seed from "@/src/data/solutions/seed.json";
import type { BrandContent, ConnectorsContent, LandingContent, SolutionIndustry, SolutionUseCase } from "@/src/types/site";

const SEED = seed as unknown as { industries: SolutionIndustry[]; useCases: SolutionUseCase[] };
const DEFAULTS = { landing: DEFAULT_LANDING, brand: DEFAULT_BRAND, connectors: DEFAULT_CONNECTORS, platform: DEFAULT_PLATFORM, text: {} as Record<string, string> };
export type SettingKey = keyof typeof DEFAULTS;
export const isSettingKey = (key: string): key is SettingKey => Object.hasOwn(DEFAULTS, key);

let ready: Promise<void> | null = null;

async function createTables() {
  const pool = getMysqlPool();
  await pool.query(`CREATE TABLE IF NOT EXISTS site_settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    value LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const legacy = await upgradeLegacyTables();
  for (const statement of SCHEMA) await pool.query(statement);

  const [marker] = await pool.query<RowDataPacket[]>("SELECT 1 FROM site_settings WHERE setting_key = 'solutions_seeded'");
  if (!marker.length) {
    for (const item of SEED.industries) await insertIndustry(item, true);
    for (const item of SEED.useCases) await insertUseCase(item, true);
    await pool.execute("INSERT IGNORE INTO site_settings (setting_key, value) VALUES ('solutions_seeded', '1')");
  }
  for (const item of legacy.industries) await insertIndustry(item);
  for (const item of legacy.useCases) await insertUseCase(item);

  const [connectors] = await pool.query<RowDataPacket[]>("SELECT 1 FROM site_settings WHERE setting_key = 'connectors_seeded'");
  if (!connectors.length) {
    const [saved] = await pool.query<RowDataPacket[]>("SELECT value FROM site_settings WHERE setting_key = 'connectors'");
    await replaceConnectors((saved.length && JSON.parse(saved[0].value).groups) || DEFAULT_CONNECTORS.groups);
    await pool.execute("INSERT IGNORE INTO site_settings (setting_key, value) VALUES ('connectors_seeded', '1')");
  }
}

/** The first release kept each record as one JSON blob. Those tables are renamed to *_v1 and copied. */
async function upgradeLegacyTables() {
  const pool = getMysqlPool();
  const result = { industries: [] as SolutionIndustry[], useCases: [] as SolutionUseCase[] };
  for (const [table, target] of [["solution_industries", result.industries], ["solution_use_cases", result.useCases]] as const) {
    const [columns] = await pool.query<RowDataPacket[]>("SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = 'data'", [table]);
    if (!columns.length) continue;
    const [rows] = await pool.query<RowDataPacket[]>(`SELECT data FROM ${table}`);
    target.push(...(rows.map((row) => JSON.parse(row.data)) as never[]));
    await pool.query(`RENAME TABLE ${table} TO ${table}_v1`);
  }
  return result;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS solution_industries (
    name VARCHAR(120) PRIMARY KEY,
    short_name VARCHAR(120) NOT NULL DEFAULT '',
    icon VARCHAR(60) NOT NULL DEFAULT '',
    visible TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS solution_use_cases (
    id VARCHAR(24) PRIMARY KEY,
    industry VARCHAR(120) NOT NULL,
    dept VARCHAR(160) NOT NULL DEFAULT '',
    area VARCHAR(160) NOT NULL DEFAULT '',
    title VARCHAR(500) NOT NULL,
    status VARCHAR(40) NOT NULL,
    customer_label VARCHAR(255) NOT NULL DEFAULT '',
    sub_segment VARCHAR(255) NOT NULL DEFAULT '',
    geo VARCHAR(120) NOT NULL DEFAULT '',
    also_applies VARCHAR(500) NOT NULL DEFAULT '',
    result TEXT NULL,
    today_text TEXT NULL,
    with_wiiz_text TEXT NULL,
    kind VARCHAR(30) NOT NULL DEFAULT '',
    agent_flow LONGTEXT NULL,
    case_study LONGTEXT NULL,
    published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_industry (industry)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS connectors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(120) NOT NULL,
    name VARCHAR(120) NOT NULL,
    logo VARCHAR(500) NOT NULL DEFAULT '',
    visible TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    UNIQUE KEY uniq_connector (category, name)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

const INDUSTRY_COLUMNS = ["name", "short_name", "icon", "visible", "sort_order"];
const USE_CASE_COLUMNS = ["id", "industry", "dept", "area", "title", "status", "customer_label", "sub_segment", "geo", "also_applies", "result", "today_text", "with_wiiz_text", "kind", "agent_flow", "case_study", "published", "sort_order"];

async function upsert(table: string, columns: string[], values: (string | number | null)[], ignore = false) {
  const marks = columns.map(() => "?").join(", ");
  const update = ignore ? "" : ` ON DUPLICATE KEY UPDATE ${columns.slice(1).map((c) => `${c} = VALUES(${c})`).join(", ")}`;
  await getMysqlPool().execute(`INSERT ${ignore ? "IGNORE " : ""}INTO ${table} (${columns.join(", ")}) VALUES (${marks})${update}`, values);
}

const insertIndustry = (i: SolutionIndustry, ignore = false) =>
  upsert("solution_industries", INDUSTRY_COLUMNS, [i.name, i.shortName ?? "", i.icon ?? "", i.visible === false ? 0 : 1, i.sortOrder ?? 0], ignore);

const insertUseCase = (u: SolutionUseCase, ignore = false) =>
  upsert("solution_use_cases", USE_CASE_COLUMNS, [
    u.id, u.industry, u.dept ?? "", u.area ?? "", u.title, u.status, u.customerLabel ?? "", u.subSegment ?? "", u.geo ?? "", u.alsoApplies ?? "",
    u.result ?? "", u.today ?? "", u.withWiiz ?? "", u.kind ?? "", u.flow ? JSON.stringify(u.flow) : null, u.featured ? JSON.stringify(u.featured) : null,
    u.published ? 1 : 0, u.sortOrder ?? 0,
  ], ignore);

const toUseCase = (row: RowDataPacket): SolutionUseCase => ({
  id: row.id, industry: row.industry, dept: row.dept, area: row.area, title: row.title, status: row.status,
  customerLabel: row.customer_label, subSegment: row.sub_segment, geo: row.geo, alsoApplies: row.also_applies,
  result: row.result ?? "", today: row.today_text ?? "", withWiiz: row.with_wiiz_text ?? "", kind: row.kind,
  flow: row.agent_flow ? JSON.parse(row.agent_flow) : null, featured: row.case_study ? JSON.parse(row.case_study) : null,
  published: Boolean(row.published), sortOrder: row.sort_order,
});

async function replaceConnectors(groups: ConnectorsContent["groups"]) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("DELETE FROM connectors");
    let order = 0;
    for (const group of groups) {
      for (const item of group.items) {
        if (!item.name.trim()) continue;
        await connection.execute("INSERT IGNORE INTO connectors (category, name, logo, visible, sort_order) VALUES (?, ?, ?, ?, ?)", [group.title, item.name, item.image ?? "", item.visible ? 1 : 0, ++order]);
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function readConnectorGroups(): Promise<ConnectorsContent["groups"]> {
  const rows = await queryRows<RowDataPacket>("SELECT category, name, logo, visible FROM connectors ORDER BY sort_order, id");
  const groups = new Map<string, ConnectorsContent["groups"][number]>();
  for (const row of rows) {
    if (!groups.has(row.category)) groups.set(row.category, { title: row.category, items: [] });
    groups.get(row.category)!.items.push({ visible: Boolean(row.visible), name: row.name, image: row.logo });
  }
  return [...groups.values()];
}

function ensureTables() {
  ready ??= createTables().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

export async function readSetting<K extends SettingKey>(key: K): Promise<(typeof DEFAULTS)[K]> {
  await ensureTables();
  const rows = await queryRows<RowDataPacket & { value: string }>("SELECT value FROM site_settings WHERE setting_key = ?", [key]);
  // "text" holds free-form overrides, so there is nothing to merge it with.
  const value = key === "text" ? (rows.length ? JSON.parse(rows[0].value) : {}) : rows.length ? withDefaults(DEFAULTS[key], JSON.parse(rows[0].value)) : DEFAULTS[key];
  if (key === "connectors") return { ...value, groups: await readConnectorGroups() };
  return value;
}

/** Content saved before a field or section existed picks up the default for it. */
function withDefaults<T extends object>(defaults: T, saved: Record<string, unknown>): T {
  const result = { ...defaults, ...saved } as Record<string, unknown>;
  for (const [name, value] of Object.entries(defaults)) {
    if (value && typeof value === "object" && !Array.isArray(value)) result[name] = { ...value, ...(saved[name] as object | undefined) };
  }
  const order = result.sectionOrder as { key: string }[] | undefined;
  if (order) {
    const full = (defaults as { sectionOrder: { key: string; visible: boolean }[] }).sectionOrder;
    const next = [...order];
    full.forEach((section, index) => {
      if (!next.some((item) => item.key === section.key)) next.splice(index, 0, section);
    });
    result.sectionOrder = next;
  }
  const news = result.achievements as { items?: Record<string, unknown>[] } | undefined;
  if (news?.items) result.achievements = { ...news, items: news.items.map((item) => ({ ...item, details: item.details ?? "", gallery: item.gallery ?? [] })) };
  const platform = result.architecture as { stack?: { journey?: unknown } } | undefined;
  if (platform?.stack && !platform.stack.journey) platform.stack.journey = (defaults as unknown as { architecture: { stack: { journey: unknown } } }).architecture.stack.journey;
  if (Array.isArray(result.sections)) {
    const initial = (defaults as unknown as { sections: { heading: string; visual: string }[] }).sections;
    result.sections = (result.sections as { heading: string; visual?: string }[]).map((s) => ({ ...s, visual: s.visual ?? initial.find((d) => d.heading === s.heading)?.visual ?? "grid" }));
  }
  return result as T;
}

export async function writeSetting(key: SettingKey, value: unknown) {
  await ensureTables();
  let stored = value;
  if (key === "connectors") {
    const { groups, ...rest } = value as ConnectorsContent;
    await replaceConnectors(groups ?? []);
    stored = rest;
  }
  await getMysqlPool().execute(
    "INSERT INTO site_settings (setting_key, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)",
    [key, JSON.stringify(stored)],
  );
}

export async function resetSetting(key: SettingKey) {
  await ensureTables();
  if (key === "connectors") await replaceConnectors(DEFAULT_CONNECTORS.groups);
  await getMysqlPool().execute("DELETE FROM site_settings WHERE setting_key = ?", [key]);
}

export async function readSolutions(): Promise<{ industries: SolutionIndustry[]; useCases: SolutionUseCase[] }> {
  await ensureTables();
  const [industries, useCases] = await Promise.all([
    queryRows<RowDataPacket>("SELECT * FROM solution_industries ORDER BY sort_order, name"),
    queryRows<RowDataPacket>("SELECT * FROM solution_use_cases ORDER BY sort_order, id"),
  ]);
  return {
    industries: industries.map((row) => ({ name: row.name, shortName: row.short_name, icon: row.icon, visible: Boolean(row.visible), sortOrder: row.sort_order })),
    useCases: useCases.map(toUseCase),
  };
}

/** Only what visitors may see: published use cases in visible industries. */
async function readPublicSolutionsRaw() {
  noStore();
  const data = await readSolutions().catch((error) => {
    console.error("Failed to read solutions, using the bundled copy:", error);
    return SEED;
  });
  const industries = data.industries.filter((item) => item.visible);
  const visible = new Set(industries.map((item) => item.name));
  const useCases = data.useCases.filter((item) => item.published && visible.has(item.industry));
  return { industries: industries.filter((i) => useCases.some((u) => u.industry === i.name)), useCases };
}

export async function readPublicSetting<K extends SettingKey>(key: K): Promise<(typeof DEFAULTS)[K]> {
  noStore();
  return readSetting(key).then(houseStyle).catch((error) => {
    console.error(`Failed to read "${key}" settings, using defaults:`, error);
    return DEFAULTS[key];
  });
}

export async function saveUseCase(item: SolutionUseCase) {
  await ensureTables();
  await insertUseCase(item);
}

export async function saveIndustry(item: SolutionIndustry) {
  await ensureTables();
  await insertIndustry(item);
}

export async function deleteUseCase(id: string) {
  await ensureTables();
  await getMysqlPool().execute("DELETE FROM solution_use_cases WHERE id = ?", [id]);
}

/** Replaces the industry list. Renamed industries carry their use cases with them. */
export async function saveIndustries(items: (SolutionIndustry & { previousName?: string })[]) {
  await ensureTables();
  const { useCases } = await readSolutions();
  const renames = new Map(items.filter((i) => i.previousName && i.previousName !== i.name).map((i) => [i.previousName as string, i.name]));
  const names = new Set(items.map((i) => i.name));
  const orphan = useCases.find((u) => !names.has(renames.get(u.industry) ?? u.industry));
  if (orphan) throw new RangeError(`"${orphan.industry}" still has use cases. Move them before removing it.`);

  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("DELETE FROM solution_industries");
    for (const [index, { previousName: _previous, ...item }] of items.entries()) {
      const next = { ...item, sortOrder: index + 1 };
      await connection.execute("INSERT INTO solution_industries (name, short_name, icon, visible, sort_order) VALUES (?, ?, ?, ?, ?)", [next.name, next.shortName ?? "", next.icon ?? "", next.visible === false ? 0 : 1, next.sortOrder]);
    }
    for (const useCase of useCases) {
      const to = renames.get(useCase.industry);
      if (to) await connection.execute("UPDATE solution_use_cases SET industry = ? WHERE id = ?", [to, useCase.id]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function readPublicSolutions(...args: Parameters<typeof readPublicSolutionsRaw>) {
  return houseStyle(await readPublicSolutionsRaw(...args));
}
