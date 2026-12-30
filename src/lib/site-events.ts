import type { RowDataPacket } from "mysql2";
import { getMysqlPool } from "@/src/lib/mysql";

// First-party click stream. Holds no names, emails, typed values or IP addresses.
export const EVENT_NAMES = ["page_view", "ui_click", "outbound_click", "scroll_depth", "hero_cta_click", "otp_sent", "otp_failed", "signup_complete", "generate_lead"];
const KEEP_DAYS = 180;

export type SiteEvent = { name: string; path: string; label: string; target: string; session: string; device: string };

let ready: Promise<unknown> | null = null;
const ensure = () =>
  (ready ??= getMysqlPool().query(`CREATE TABLE IF NOT EXISTS site_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(32) NOT NULL,
    path VARCHAR(160) NOT NULL,
    label VARCHAR(80) NOT NULL DEFAULT '',
    target VARCHAR(160) NOT NULL DEFAULT '',
    session CHAR(16) NOT NULL,
    device VARCHAR(8) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
    .then(() => getMysqlPool().query(`DELETE FROM site_events WHERE created_at < NOW() - INTERVAL ${KEEP_DAYS} DAY`))
    .catch((error) => {
      ready = null;
      throw error;
    }));

export async function saveEvent(e: SiteEvent) {
  await ensure();
  await getMysqlPool().execute("INSERT INTO site_events (name, path, label, target, session, device) VALUES (?, ?, ?, ?, ?, ?)", [e.name, e.path, e.label, e.target, e.session, e.device]);
}

export async function eventReport(days: number) {
  await ensure();
  const since = `created_at >= NOW() - INTERVAL ${Math.trunc(days)} DAY`;
  const rows = async (sql: string) => (await getMysqlPool().query<RowDataPacket[]>(sql))[0];
  const [totals, daily, pages, clicks, funnel, devices] = await Promise.all([
    rows(`SELECT COUNT(DISTINCT session) visits, SUM(name='page_view') views, SUM(name IN ('ui_click','outbound_click','hero_cta_click')) clicks, SUM(name='generate_lead') leads, SUM(name='signup_complete') signups FROM site_events WHERE ${since}`),
    rows(`SELECT DATE_FORMAT(created_at,'%Y-%m-%d') day, COUNT(DISTINCT session) visits, SUM(name='page_view') views FROM site_events WHERE ${since} GROUP BY day ORDER BY day DESC`),
    rows(`SELECT path, SUM(name='page_view') views, COUNT(DISTINCT session) visits, SUM(name='scroll_depth' AND label='90') read_to_end FROM site_events WHERE ${since} GROUP BY path ORDER BY views DESC LIMIT 25`),
    rows(`SELECT label, path, target, COUNT(*) clicks FROM site_events WHERE ${since} AND name IN ('ui_click','outbound_click','hero_cta_click') GROUP BY label, path, target ORDER BY clicks DESC LIMIT 40`),
    rows(`SELECT COUNT(DISTINCT IF(path='/register', session, NULL)) opened, COUNT(DISTINCT IF(name='otp_sent', session, NULL)) code_sent, COUNT(DISTINCT IF(name='signup_complete', session, NULL)) completed FROM site_events WHERE ${since}`),
    rows(`SELECT device, COUNT(DISTINCT session) visits FROM site_events WHERE ${since} GROUP BY device`),
  ]);
  return { totals: totals[0], daily, pages, clicks, funnel: funnel[0], devices };
}
