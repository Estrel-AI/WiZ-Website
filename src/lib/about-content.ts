import type { RowDataPacket } from "mysql2";
import { getMysqlPool } from "@/src/lib/mysql";

const VISION = {
  heading: "Make Enterprise AI Adoption Accessible, Secure, Scalable And Outcome-Driven",
  description: "Orchestrate AI. Transform Business.",
};

const MISSIONS = [
  "To bridge the gap between AI experimentation and enterprise-wide adoption by intelligently agentifying complex business processes across people, systems and AI agents.",
  "To give organizations a Sovereign Enterprise Agentic AI Orchestration Platform to Build, Orchestrate, Connect, Monitor, Govern and Deploy AI agents at scale.",
  "To keep organizations in control of their data, infrastructure and AI governance, across SaaS, private cloud and fully on-premises environments.",
  "To deliver measurable business value through responsible AI innovation.",
];

let done: Promise<void> | null = null;

/** Writes the December 2026 Vision and Mission once. After that they are edited in the CMS as before; the old missions are switched off, not deleted. */
export function applyAboutContent() {
  return (done ??= run().catch((error) => {
    done = null;
    console.error("About content update failed", error);
  }));
}

async function run() {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const [marker] = await connection.execute<RowDataPacket[] & { affectedRows?: number }>("INSERT IGNORE INTO site_settings (setting_key, value) VALUES ('about_content_2026_12', '1')");
    if ((marker as unknown as { affectedRows: number }).affectedRows) {
      await connection.execute(
        "INSERT INTO section_headers (section_key, badge_text, heading, description) VALUES ('VISION', 'Our Vision', ?, ?) ON DUPLICATE KEY UPDATE badge_text = VALUES(badge_text), heading = VALUES(heading), description = VALUES(description)",
        [VISION.heading, VISION.description]);
      await connection.execute("UPDATE our_missions SET is_active = 0");
      for (const [index, content] of MISSIONS.entries()) await connection.execute("INSERT INTO our_missions (content, display_order, is_active) VALUES (?, ?, 1)", [content, index + 1]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
