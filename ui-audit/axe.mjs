// Runs axe-core (WCAG 2.0/2.1 A + AA) on every crawled page in light and dark theme,
// plus the dialog states. Writes out/axe.json.
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { launch, context, settle, BASE, OUT } from "./lib/session.mjs";
import { recipes } from "./states.mjs";

const pages = JSON.parse(fs.readFileSync(path.join(OUT, "pages.json"), "utf8"));
const ANON = ["/login", "/login/forgot-password"];
const STATES = recipes.filter((r) => ["add-dialog", "edit-dialog"].includes(r.name));
const results = [];

async function analyze(page, meta) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  for (const v of r.violations)
    results.push({
      ...meta,
      id: v.id,
      impact: v.impact,
      help: v.help,
      tags: v.tags.filter((t) => /^wcag\d/.test(t)),
      count: v.nodes.length,
      nodes: v.nodes.slice(0, 6).map((n) => ({ target: n.target.join(" "), html: n.html.slice(0, 200), summary: (n.failureSummary || "").split("\n").slice(1, 3).join(" ").slice(0, 240) })),
    });
}

const { browser } = await launch();
for (const theme of ["light", "dark"]) {
  const ctx = await context(browser, "desktop", theme);
  for (const p of pages) {
    const page = await ctx.newPage();
    page.setDefaultTimeout(7000);
    if (ANON.includes(p.route)) await ctx.clearCookies();
    await page.goto(BASE + p.url).catch(() => {});
    await settle(page);
    await analyze(page, { route: p.route, url: p.url, area: p.area, theme, state: "default" }).catch((e) => console.log("axe error", p.route, e.message));
    await page.close();
    if (ANON.includes(p.route)) continue;
    for (const s of STATES) {
      const sp = await ctx.newPage();
      sp.setDefaultTimeout(7000);
      await sp.goto(BASE + p.url).catch(() => {});
      await settle(sp);
      if (await s.run(sp).catch(() => false)) await analyze(sp, { route: p.route, url: p.url, area: p.area, theme, state: s.name }).catch(() => {});
      await sp.close();
    }
    process.stdout.write(".");
  }
  await ctx.close();
  // Anonymous pages cleared cookies; restore the session for the next theme.
  await (await import("./lib/session.mjs")).createSession(browser);
}
await browser.close();

fs.writeFileSync(path.join(OUT, "axe.json"), JSON.stringify(results, null, 2));
const agg = {};
for (const r of results) {
  const k = `${r.theme}|${r.impact}|${r.id}`;
  agg[k] ||= { theme: r.theme, impact: r.impact, id: r.id, help: r.help, pages: new Set(), nodes: 0 };
  agg[k].pages.add(r.route);
  agg[k].nodes += r.count;
}
const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
console.log("\n");
for (const a of Object.values(agg).sort((x, y) => order[x.impact] - order[y.impact] || y.nodes - x.nodes))
  console.log(`${a.theme.padEnd(5)} ${a.impact.padEnd(9)} ${a.id.padEnd(28)} pages=${String(a.pages.size).padEnd(3)} nodes=${String(a.nodes).padEnd(4)} ${a.help}`);
