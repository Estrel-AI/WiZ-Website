// Writes the list of API routes shown in Admin > Tables and APIs.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "src/app");
const routes = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name === "route.ts") {
      const source = readFileSync(path, "utf8");
      const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"].filter((m) => new RegExp(`export\\s+(async\\s+function|function|const)\\s+${m}\\b`).test(source));
      const url = dir.slice(root.length).split("/").filter((part) => !/^\(.*\)$/.test(part)).join("/") || "/";
      routes.push({ url, methods, file: path.slice(process.cwd().length + 1), adminOnly: /isAdminAuthenticated|assertAdmin|requireAdmin/.test(source), source });
    }
  }
};
walk(root);
routes.sort((a, b) => a.url.localeCompare(b.url));
writeFileSync(join(process.cwd(), "src/data/api-routes.json"), JSON.stringify(routes));
console.log(`Listed ${routes.length} API routes`);
