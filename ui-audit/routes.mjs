// Builds routes.json from the F# sources: GET page routes (no partials).
import fs from "node:fs";
import path from "node:path";
import { OUT } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const DIRS = ["Works.UI", "Works.App.Accounting/UI"];

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ["bin", "obj"].includes(e.name) ? [] : walk(p);
    return p.endsWith(".fs") ? [p] : [];
  });

const routes = [];
for (const file of DIRS.flatMap((d) => walk(path.join(REPO, d)))) {
  const text = fs.readFileSync(file, "utf8");
  // Split into verb blocks: GET [ ... ] POST [ ... ]
  const verbRe = /\b(GET|POST|PUT|DELETE|PATCH)\s*\[/g;
  const marks = [...text.matchAll(verbRe)].map((m) => ({ verb: m[1], at: m.index }));
  const verbAt = (i) => [...marks].reverse().find((m) => m.at < i)?.verb;
  for (const m of text.matchAll(/\b(routef?)\s+"([^"]+)"/g)) {
    const verb = verbAt(m.index);
    const route = m[2];
    if (verb !== "GET" || route.includes("/partials")) continue;
    const line = text.slice(0, m.index).split("\n").length;
    routes.push({ route, parametric: m[1] === "routef", file: path.relative(REPO, file), line, area: areaOf(route, file) });
  }
}

function areaOf(route, file) {
  if (route.startsWith("/accounting")) return "accounting";
  const rel = file.split("Works.UI/")[1] || "";
  const dir = rel.includes("/") ? rel.split("/")[0] : path.basename(rel, ".fs");
  return dir.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

const unique = [...new Map(routes.map((r) => [r.route, r])).values()].sort((a, b) => a.route.localeCompare(b.route));
fs.writeFileSync(path.join(OUT, "routes.json"), JSON.stringify(unique, null, 2));
console.log(`routes: ${unique.length} (${unique.filter((r) => r.parametric).length} parametric)`);
for (const r of unique) console.log(r.parametric ? "  f" : "   ", r.route, "-", r.file + ":" + r.line);
