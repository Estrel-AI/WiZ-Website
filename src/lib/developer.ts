import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { getMysqlPool } from "@/src/lib/mysql";

/** Tables whose rows may be changed here. Every other table shows its structure only. */
export const EDITABLE = ["solution_industries", "solution_use_cases", "connectors", "site_settings"];

/**
 * The admin sign-in alone is not enough to read the database: a second key, set on the server, is required.
 * With no key configured the whole feature is off.
 */
export async function developerGuard(request: Request) {
  const deny = (message: string, status: number) => NextResponse.json({ message }, { status });
  if (!(await isAdminAuthenticated())) return deny("Unauthorized", 401);
  const key = process.env.DEVELOPER_ACCESS_KEY ?? "";
  if (key.length < 24) return deny("This screen is switched off. Set DEVELOPER_ACCESS_KEY (24 characters or more) on the server and restart.", 403);
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(digest(request.headers.get("x-developer-key") ?? ""), digest(key))) return deny("That developer key is not correct.", 403);
  return null;
}

export async function listTables() {
  const [rows] = await getMysqlPool().query<RowDataPacket[]>(
    "SELECT table_name AS name, table_rows AS approx FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name");
  return rows.map((row) => ({ name: String(row.name), rows: Number(row.approx ?? 0), editable: EDITABLE.includes(String(row.name)) }));
}

async function columnsOf(table: string) {
  const [rows] = await getMysqlPool().query<RowDataPacket[]>(
    "SELECT column_name AS name, column_type AS type, is_nullable AS nullable, column_key AS keyType, column_default AS fallback FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? ORDER BY ordinal_position", [table]);
  return rows.map((r) => ({ name: String(r.name), type: String(r.type), nullable: r.nullable === "YES", primary: r.keyType === "PRI", fallback: r.fallback as string | null }));
}

export async function describeTable(table: string, page: number) {
  const columns = await columnsOf(table);
  if (!columns.length) return null;
  const editable = EDITABLE.includes(table);
  let rows: RowDataPacket[] = [];
  if (editable) [rows] = await getMysqlPool().query<RowDataPacket[]>("SELECT * FROM ?? LIMIT 25 OFFSET ?", [table, Math.max(0, page) * 25]);
  return { columns, rows, editable };
}

/** Changes one value of one row, found by its primary key. */
export async function updateCell(table: string, id: string, column: string, value: string | null) {
  if (!EDITABLE.includes(table)) throw new RangeError("Rows in this table cannot be changed here.");
  const columns = await columnsOf(table);
  const primary = columns.find((c) => c.primary);
  const target = columns.find((c) => c.name === column);
  if (!primary || !target || target.primary) throw new RangeError("That column cannot be changed.");
  if (value && ["agent_flow", "case_study", "value"].includes(column) && /^\s*[[{]/.test(value)) {
    try { JSON.parse(value); } catch { throw new RangeError("That is not valid JSON, so it was not saved."); }
  }
  await getMysqlPool().query("UPDATE ?? SET ?? = ? WHERE ?? = ?", [table, column, value, primary.name, id]);
}

const TYPES: Record<string, string> = { "short text": "VARCHAR(255)", "long text": "TEXT", number: "INT", "yes or no": "TINYINT(1)" };

/** Only ever adds an empty column. Renaming or removing columns would break the website. */
export async function addColumn(table: string, name: string, type: string) {
  if (!EDITABLE.includes(table)) throw new RangeError("Columns cannot be added to this table here.");
  if (!/^[a-z][a-z0-9_]{1,40}$/.test(name)) throw new RangeError("Use lower-case letters, numbers and underscores for the column name.");
  if (!Object.hasOwn(TYPES, type)) throw new RangeError("Unknown column type.");
  if ((await columnsOf(table)).some((c) => c.name === name)) throw new RangeError("That column already exists.");
  await getMysqlPool().query(`ALTER TABLE ?? ADD COLUMN ?? ${TYPES[type]} NULL`, [table, name]);
}
