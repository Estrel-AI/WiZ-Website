import { parseCsv, toCsv } from "@/src/lib/csv";
import { readSetting, readSolutions, saveIndustry, saveUseCase, writeSetting } from "@/src/lib/site-store";
import { SOLUTION_STATUSES, type SolutionFlow, type SolutionStory, type SolutionUseCase } from "@/src/types/site";

type Row = Record<string, string>;

const yes = (value: string | undefined, fallback: boolean) => (value === undefined || value.trim() === "" ? fallback : /^(yes|true|1|y)$/i.test(value.trim()));
const flag = (value: boolean) => (value ? "yes" : "no");

const PLAIN = {
  industry: "industry", team: "dept", area: "area", title: "title", status: "status", customer_label: "customerLabel",
  sub_segment: "subSegment", geography: "geo", also_applies_to: "alsoApplies", result: "result", today: "today", with_wiiz: "withWiiz",
} as const;
const STORY = {
  case_headline: "headline", case_summary: "summary", case_title: "title", case_label: "label", case_place: "place",
  case_problem: "challenge", case_value: "value", case_icon: "icon",
} as const;
const USE_CASE_HEADERS = ["id", ...Object.keys(PLAIN), "published", "starts_when", "agent_steps", "outcome", "integrations", "measures", ...Object.keys(STORY)];

// One agent per line inside the cell: name | what it does | example output | person
const stepsToText = (flow: SolutionFlow | null) =>
  (flow?.steps ?? []).map((s) => [s.name, s.does, s.sample, s.human ? "person" : ""].map((v) => (v ?? "").replace(/[|\r\n]+/g, " ")).join(" | ")).join("\n");
const textToSteps = (text: string) =>
  text.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
    const [name = "", does = "", sample = "", human = ""] = line.split("|").map((v) => v.trim());
    return { name, does, sample, human: /person|human|yes/i.test(human) };
  });

async function exportUseCases() {
  const { useCases } = await readSolutions();
  return toCsv(USE_CASE_HEADERS, useCases.map((u) => [
    u.id,
    ...Object.values(PLAIN).map((key) => u[key] ?? ""),
    flag(u.published), u.flow?.trigger ?? "", stepsToText(u.flow), u.flow?.outcome ?? "", (u.flow?.systems ?? []).join("; "), (u.flow?.measures ?? []).join("; "),
    ...Object.values(STORY).map((key) => u.featured?.[key] ?? ""),
  ]));
}

async function importUseCases(rows: Row[]) {
  const { industries, useCases } = await readSolutions();
  const byId = new Map(useCases.map((u) => [u.id, u]));
  let order = Math.max(0, ...useCases.map((u) => u.sortOrder));
  const errors: string[] = [];
  const changes: SolutionUseCase[] = [];
  let added = 0;

  rows.forEach((row, index) => {
    const id = (row.id ?? "").trim().toUpperCase();
    const fail = (message: string) => errors.push(`Row ${index + 2}: ${message}`);
    if (!/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(id)) return fail("the id may only contain letters, numbers and hyphens.");
    const old = byId.get(id);
    const item: SolutionUseCase = old
      ? { ...old }
      : { id, industry: "", dept: "", area: "", title: "", status: "Catalogue", customerLabel: "", subSegment: "", geo: "", alsoApplies: "", result: "", flow: null, featured: null, published: false, sortOrder: ++order };

    // A column that is not in the file keeps its current value.
    for (const [header, key] of Object.entries(PLAIN)) if (header in row) item[key] = row[header].trim();
    const status = SOLUTION_STATUSES.find((s) => [s.value, s.label].some((v) => v.toLowerCase() === item.status.toLowerCase()));
    if (!status) return fail(`unknown status "${item.status}".`);
    item.status = status.value;
    if (!item.title || !item.dept) return fail("title and team are required.");
    if (!industries.some((i) => i.name === item.industry)) return fail(`unknown industry "${item.industry}". Add it under industries first.`);
    item.published = yes(row.published, item.published);

    if ("agent_steps" in row) {
      const steps = textToSteps(row.agent_steps);
      const before = item.flow;
      const list = (cell: string | undefined, kept: string[] | undefined) => cell === undefined ? kept : cell.split(";").map((v) => v.trim()).filter(Boolean);
      item.flow = steps.length ? {
        ...before,
        trigger: row.starts_when ?? before?.trigger ?? "",
        steps: steps.map((step) => ({ ...before?.steps.find((s) => s.name === step.name), ...step })),
        outcome: row.outcome ?? before?.outcome ?? "",
        systems: list(row.integrations, before?.systems),
        measures: list(row.measures, before?.measures),
      } : null;
    }
    if ("case_headline" in row) {
      if (!row.case_headline.trim()) item.featured = null;
      else {
        const story = { headline: "", summary: "", title: "", label: "", place: "", icon: "ti-building-bank", ...item.featured } as SolutionStory;
        for (const [header, key] of Object.entries(STORY)) if (header in row) story[key] = row[header];
        item.featured = story;
      }
    }
    if (!old) added++;
    changes.push(item);
  });

  if (errors.length) return { errors };
  for (const item of changes) await saveUseCase(item);
  return { added, updated: changes.length - added };
}

async function exportIndustries() {
  const { industries } = await readSolutions();
  return toCsv(["name", "short_name", "icon", "visible", "sort_order"], industries.map((i) => [i.name, i.shortName, i.icon, flag(i.visible), i.sortOrder]));
}

async function importIndustries(rows: Row[]) {
  const { industries } = await readSolutions();
  const byName = new Map(industries.map((i) => [i.name, i]));
  const errors = rows.flatMap((row, index) => (row.name?.trim() ? [] : [`Row ${index + 2}: name is required.`]));
  if (errors.length) return { errors };
  let added = 0;
  for (const row of rows) {
    const name = row.name.trim();
    const old = byName.get(name);
    if (!old) added++;
    await saveIndustry({
      name,
      shortName: row.short_name ?? old?.shortName ?? "",
      icon: row.icon ?? old?.icon ?? "ti-building-bank",
      visible: yes(row.visible, old?.visible ?? true),
      sortOrder: Number(row.sort_order) || old?.sortOrder || industries.length + added,
    });
  }
  return { added, updated: rows.length - added };
}

async function exportConnectors() {
  const { groups } = await readSetting("connectors");
  return toCsv(["category", "name", "logo", "visible"], groups.flatMap((g) => g.items.map((i) => [g.title, i.name, i.image, flag(i.visible)])));
}

async function importConnectors(rows: Row[]) {
  const errors = rows.flatMap((row, index) => {
    if (!row.category?.trim() || !row.name?.trim()) return [`Row ${index + 2}: category and name are required.`];
    if (row.logo && !/^(\/(?!\/)|https?:\/\/)/i.test(row.logo.trim())) return [`Row ${index + 2}: the logo must be a site path or an https:// address.`];
    return [];
  });
  if (errors.length) return { errors };
  const content = await readSetting("connectors");
  let added = 0;
  for (const row of rows) {
    const category = row.category.trim();
    const name = row.name.trim();
    let group = content.groups.find((g) => g.title === category);
    if (!group) content.groups.push((group = { title: category, items: [] }));
    const item = group.items.find((i) => i.name.toLowerCase() === name.toLowerCase());
    if (item) Object.assign(item, { image: row.logo ?? item.image, visible: yes(row.visible, item.visible) });
    else {
      group.items.push({ name, image: row.logo ?? "", visible: yes(row.visible, true) });
      added++;
    }
  }
  await writeSetting("connectors", content);
  return { added, updated: rows.length - added };
}

export const DATA_TABLES = {
  "use-cases": { export: exportUseCases, import: importUseCases },
  industries: { export: exportIndustries, import: importIndustries },
  connectors: { export: exportConnectors, import: importConnectors },
};

export async function importCsv(table: keyof typeof DATA_TABLES, text: string) {
  const rows = parseCsv(text);
  if (!rows.length) return { errors: ["The file has no rows."] };
  return DATA_TABLES[table].import(rows);
}
