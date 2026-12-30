import type { RowDataPacket } from "mysql2";
import { getMysqlPool } from "@/src/lib/mysql";

export const ENQUIRY_FIELDS: Record<string, string[]> = {
  contact: ["name", "email", "subject", "message"],
  partner: ["first_name", "last_name", "email", "job_title", "mobile_phone", "organization", "company_website", "primary_industry", "program_system_integration", "program_technology", "program_education"],
  roi: ["name", "email", "organization", "estimate"],
};

export const ENQUIRY_STATUSES = ["New", "Contacted", "Qualified", "Closed"];

// Added for follow-up in the CMS; tables made earlier gain the columns on first use.
async function addLeadColumns() {
  const [rows] = await getMysqlPool().query<RowDataPacket[]>("SHOW COLUMNS FROM site_enquiries");
  const have = new Set(rows.map((row) => String(row.Field)));
  if (!have.has("status")) await getMysqlPool().query("ALTER TABLE site_enquiries ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'New'");
  if (!have.has("note")) await getMysqlPool().query("ALTER TABLE site_enquiries ADD COLUMN note VARCHAR(1000) NOT NULL DEFAULT ''");
}

export async function updateEnquiry(id: number, status: string, note: string) {
  await ensure();
  await getMysqlPool().execute("UPDATE site_enquiries SET status = ?, note = ? WHERE id = ?", [status, note.slice(0, 1000), id]);
}

let ready: Promise<unknown> | null = null;
const ensure = () =>
  (ready ??= getMysqlPool().query(`CREATE TABLE IF NOT EXISTS site_enquiries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    form VARCHAR(20) NOT NULL,
    email VARCHAR(254) NOT NULL,
    details TEXT NOT NULL,
    sent TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).then(addLeadColumns).catch((error) => {
    ready = null;
    throw error;
  }));

export async function saveEnquiry(form: string, data: Record<string, unknown>, sent: boolean) {
  await ensure();
  const details: Record<string, string> = {};
  for (const field of ENQUIRY_FIELDS[form]) details[field] = String(data[field] ?? "").slice(0, field === "message" ? 4000 : 254);
  await getMysqlPool().execute("INSERT INTO site_enquiries (form, email, details, sent) VALUES (?, ?, ?, ?)", [form, details.email, JSON.stringify(details), sent ? 1 : 0]);
}

export async function listEnquiries() {
  await ensure();
  const [rows] = await getMysqlPool().query<RowDataPacket[]>("SELECT id, form, details, sent, status, note, created_at FROM site_enquiries ORDER BY id DESC LIMIT 1000");
  return rows.map((row) => ({ id: row.id as number, form: String(row.form), details: JSON.parse(row.details) as Record<string, string>, sent: Boolean(row.sent), status: String(row.status), note: String(row.note), receivedAt: new Date(row.created_at).toISOString() }));
}
