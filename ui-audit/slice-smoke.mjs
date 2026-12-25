// Visits every non-parametric GET page route as admin (organization selected) and records
// status, final URL and whether the page shows an error. Compare two runs to spot regressions.
// Usage: WORKS_URL=http://localhost:5268 node slice-smoke.mjs <out.json>
import fs from "node:fs";
import path from "node:path";
import { launch, context, settle, BASE } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const out = process.argv[2] || "slice-smoke.json";

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ["bin", "obj", "node_modules", ".git", ".tools"].includes(e.name) || e.name.startsWith(".") ? [] : walk(p);
    return p.endsWith(".fs") ? [p] : [];
  });

const routes = new Set();
for (const file of walk(REPO).filter((f) => /\/Works\.[^/]+\//.test(f) && !f.includes("Works.App.Accounting") && !f.includes("Works.E2E") && !f.includes("Works.Tests"))) {
  const text = fs.readFileSync(file, "utf8");
  const marks = [...text.matchAll(/\b(GET|POST|PUT|DELETE|PATCH)\s*\[/g)].map((m) => ({ verb: m[1], at: m.index }));
  const verbAt = (i) => [...marks].reverse().find((m) => m.at < i)?.verb;
  for (const m of text.matchAll(/\broute\s+"([^"]+)"/g)) {
    const route = m[1];
    if (verbAt(m.index) !== "GET" || route.includes("/partials") || route.startsWith("/api") || route.includes("logout")) continue;
    routes.add(route);
  }
}

const { browser, org } = await launch();
const ctx = await context(browser, "desktop");
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

const results = {};
for (const route of [...routes].sort()) {
  errors.length = 0;
  let status = 0;
  try {
    const res = await page.goto(BASE + route, { timeout: 20000 });
    status = res ? res.status() : 0;
    await settle(page);
  } catch (e) {
    status = -1;
  }
  const body = (await page.textContent("body").catch(() => "")) || "";
  const failed = /Um erro interno ocorreu|Internal Server Error|Exception|Sistema indisponível/i.test(body);
  results[route] = { status, url: new URL(page.url()).pathname, failed, jsErrors: errors.length };
  console.log(String(status).padEnd(4), failed ? "FAIL" : "ok  ", route);
}
await browser.close();
fs.writeFileSync(out, JSON.stringify({ base: BASE, org, results }, null, 2));
console.log(`organization: ${org}; ${Object.keys(results).length} routes -> ${out}`);
