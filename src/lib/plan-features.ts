/**
 * Pricing-plan feature lists (`plans.highlighted_features`, `plans.features`).
 *
 * Stored in the DB as a JSON array of plain strings, e.g. ["5,000 credits","Email support"].
 * Rows written before that change hold HTML (`<ul><li>…</li></ul>`); `parsePlanFeatures`
 * still reads them so nothing breaks before the data migration has run.
 *
 * Safe to import on both the server and the client (no Node-only dependencies).
 */

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function toPlainItem(value: string) {
  return decodeHtmlEntities(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/** Trims every item, strips any markup, and drops empty entries. */
export function normalizePlanFeatures(items: readonly unknown[] | null | undefined): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is string | number => typeof item === "string" || typeof item === "number")
    .map((item) => toPlainItem(String(item)))
    .filter(Boolean);
}

/** Legacy HTML (`<ul><li>…</li></ul>`, `<p>`, `<br>`) → list of plain strings. */
function parseLegacyHtml(source: string): string[] {
  const liItems = Array.from(source.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)).map((match) => match[1]);
  if (liItems.length) return normalizePlanFeatures(liItems);

  return normalizePlanFeatures(
    source.replace(/<\/(p|div|h[1-6])>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").split("\n"),
  );
}

/**
 * Reads a feature list from any shape it may arrive in: an array (API payload,
 * or a native MySQL JSON column), a JSON-array string, or legacy HTML.
 */
export function parsePlanFeatures(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return normalizePlanFeatures(value);
  if (typeof value !== "string") return [];

  const source = value.trim();
  if (!source) return [];

  if (source.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(source);
      if (Array.isArray(parsed)) return normalizePlanFeatures(parsed);
    } catch {
      // Not JSON — fall through to the legacy HTML parser.
    }
  }

  return parseLegacyHtml(source);
}

/** Value to write to the DB column: a JSON array string, or NULL when empty. */
export function serializePlanFeatures(value: unknown): string | null {
  const items = parsePlanFeatures(value);
  return items.length ? JSON.stringify(items) : null;
}
