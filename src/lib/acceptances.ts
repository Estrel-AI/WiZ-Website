import { createHash } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getMysqlPool, queryRows } from "@/src/lib/mysql";
import { getAllLegalPoliciesAdmin } from "@/src/lib/admin-legal-policies";
import { policyRegistry } from "@/src/components/website/policy-content";

let ready: Promise<void> | null = null;

function ensureTables() {
  ready ??= (async () => {
    const pool = getMysqlPool();
    // The exact wording of every policy version that someone signed up or bought under.
    await pool.execute(`CREATE TABLE IF NOT EXISTS policy_versions (
      hash CHAR(64) PRIMARY KEY,
      policy_key VARCHAR(20) NOT NULL,
      title VARCHAR(255) NOT NULL,
      last_updated VARCHAR(100) NOT NULL DEFAULT '',
      content LONGTEXT NOT NULL,
      first_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await pool.execute(`CREATE TABLE IF NOT EXISTS policy_acceptances (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      event VARCHAR(20) NOT NULL,
      email VARCHAR(255) NOT NULL,
      name VARCHAR(160) NOT NULL DEFAULT '',
      organisation VARCHAR(160) NOT NULL DEFAULT '',
      account_type VARCHAR(20) NOT NULL,
      plan VARCHAR(100) NOT NULL DEFAULT '',
      method VARCHAR(20) NOT NULL DEFAULT '',
      ticked TINYINT(1) NOT NULL DEFAULT 0,
      terms_hash CHAR(64) NOT NULL,
      privacy_hash CHAR(64) NOT NULL,
      INDEX (created_at), INDEX (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  })().catch((error) => { ready = null; throw error; });
  return ready;
}

/** Saves the wording currently shown on the website and returns its fingerprint. */
async function currentVersion(key: "terms" | "privacy") {
  const row = (await getAllLegalPoliciesAdmin()).find((p) => p.policyKey === key);
  const content = row?.content || policyRegistry[key].content;
  const title = row?.title || policyRegistry[key].title;
  const hash = createHash("sha256").update(content).digest("hex");
  await getMysqlPool().execute(
    "INSERT IGNORE INTO policy_versions (hash, policy_key, title, last_updated, content) VALUES (?, ?, ?, ?, ?)",
    [hash, key, title, row?.lastUpdated ?? "", content],
  );
  return hash;
}

export type NewAcceptance = {
  event: string; email: string; name: string; organisation: string;
  accountType: string; plan: string; method: string; ticked: boolean;
};

export async function saveAcceptance(a: NewAcceptance) {
  await ensureTables();
  const [terms, privacy] = await Promise.all([currentVersion("terms"), currentVersion("privacy")]);
  await getMysqlPool().execute<ResultSetHeader>(
    `INSERT INTO policy_acceptances (event, email, name, organisation, account_type, plan, method, ticked, terms_hash, privacy_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [a.event, a.email, a.name, a.organisation, a.accountType, a.plan, a.method, a.ticked ? 1 : 0, terms, privacy],
  );
}

export async function listAcceptances() {
  await ensureTables();
  return queryRows<RowDataPacket>(
    `SELECT a.id, DATE_FORMAT(a.created_at, '%Y-%m-%d %H:%i') AS at, a.event, a.email, a.name, a.organisation,
            a.account_type AS accountType, a.plan, a.method, a.ticked, a.terms_hash AS termsHash, a.privacy_hash AS privacyHash,
            t.last_updated AS termsDate, p.last_updated AS privacyDate
       FROM policy_acceptances a
       LEFT JOIN policy_versions t ON t.hash = a.terms_hash
       LEFT JOIN policy_versions p ON p.hash = a.privacy_hash
      ORDER BY a.id DESC LIMIT 2000`,
  );
}

export async function readPolicyVersion(hash: string) {
  await ensureTables();
  const rows = await queryRows<RowDataPacket>("SELECT title, last_updated, content FROM policy_versions WHERE hash = ?", [hash]);
  return rows[0] as { title: string; last_updated: string; content: string } | undefined;
}
