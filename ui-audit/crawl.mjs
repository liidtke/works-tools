// Crawls every GET page route (desktop + mobile) plus interactive states.
// Writes out/manifest.json and out/pages.json (resolved URLs for later checks).
import fs from "node:fs";
import path from "node:path";
import { launch, context, settle, BASE, OUT, SCREENS, fileName } from "./lib/session.mjs";
import { recipes, shellRecipes } from "./states.mjs";

const SKIP = {
  "/test": "dev test endpoint",
  "/organizations/partials/select": "dialog fragment, captured as shell state",
  "/dev/combobox/partials/fruits": "options partial",
  "/accounts-payable/payments/configuration/partials/approvals": "partial",
  "/accounts-payable/source": "file download",
  "/accounts-payable/payments/{%s}/bank-files/{%i}": "file download",
};
const ANON = ["/login", "/login/forgot-password"];

const routes = JSON.parse(fs.readFileSync(path.join(OUT, "routes.json"), "utf8"));
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const PARAM_ONLY = process.env.PARAM_ONLY === "1";
const manifest = [];
const pages = [];
const links = new Set();

const toRegex = (route) => new RegExp("^" + route.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{%i\}/g, "\\d+").replace(/\{%s\}/g, "[^/?#]+") + "$");
const slug = (r) => {
  if (r.route === "/") return "home";
  const s = r.route.replace(/^\//, "").replace(/\{%[is]\}/g, "id").replace(/\//g, "_");
  return s.startsWith(r.area + "_") ? s.slice(r.area.length + 1) : s === r.area ? "index" : s;
};

async function collectLinks(page) {
  const hrefs = await page.$$eval("a[href], [hx-get]", (as) => as.map((a) => a.getAttribute("hx-get") || a.getAttribute("href")));
  for (const h of hrefs) if (h && h.startsWith("/") && !h.startsWith("/static") && !h.includes("/partials")) links.add(h.split("#")[0]);
}
const fixedRoutes = new Set(routes.filter((r) => !r.parametric).map((r) => r.route));

async function visit(ctx, url) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const resp = await page.goto(BASE + url, { timeout: 30000 }).catch((e) => ({ status: () => 0, err: e.message }));
  await settle(page);
  return { page, status: resp.status(), finalUrl: page.url().replace(BASE, ""), errors };
}

async function shoot(page, r, state, width, full, extra = {}) {
  const file = fileName(r.area, slug(r), state, width);
  await page.screenshot({ path: path.join(SCREENS, file), fullPage: full });
  manifest.push({ route: r.route, url: r.url, area: r.area, state, width, file, status: "ok", ...extra });
}

async function capture(browser, r) {
  for (const width of ["desktop", "mobile"]) {
    const ctx = await context(browser, width);
    if (ANON.includes(r.route)) await ctx.clearCookies();
    const v = await visit(ctx, r.url);
    if (v.status >= 400 || v.status === 0 || (!ANON.includes(r.route) && v.finalUrl.startsWith("/login"))) {
      manifest.push({ route: r.route, url: r.url, area: r.area, state: "default", width, status: "failed", reason: `HTTP ${v.status} -> ${v.finalUrl}` });
      await ctx.close();
      continue;
    }
    await collectLinks(v.page);
    await shoot(v.page, r, "default", width, true, { httpStatus: v.status, finalUrl: v.finalUrl, consoleErrors: v.errors.slice(0, 5) });
    if (width === "desktop") pages.push({ ...r, finalUrl: v.finalUrl });
    await v.page.close();

    if (ANON.includes(r.route)) {
      await ctx.close();
      continue;
    }
    for (const recipe of recipes.filter((x) => x.widths.includes(width))) {
      const s = await visit(ctx, r.url);
      try {
        const take = await recipe.run(s.page, (sub) => shoot(s.page, r, `${recipe.name}-${sub}`, width, false));
        if (take) await shoot(s.page, r, recipe.name, width, false);
      } catch (e) {
        manifest.push({ route: r.route, url: r.url, area: r.area, state: recipe.name, width, status: "failed", reason: e.message.split("\n")[0] });
      }
      await s.page.close();
    }
    await ctx.close();
  }
}

const { browser, org } = await launch();
console.log("organization:", org);

const fixed = routes.filter((r) => !r.parametric && !SKIP[r.route] && (!only || only.test(r.route)));
if (PARAM_ONLY) {
  // Only collect links from the fixed pages; screenshots for them already exist.
  const ctx = await context(browser, "desktop");
  for (const r of routes.filter((r) => !r.parametric && !SKIP[r.route] && !ANON.includes(r.route))) {
    const v = await visit(ctx, r.route);
    await collectLinks(v.page);
    await v.page.close();
  }
  await ctx.close();
}
for (const r of PARAM_ONLY ? [] : fixed) {
  process.stdout.write(`  ${r.route} `);
  await capture(browser, { ...r, url: r.route });
  console.log("✓");
}

// Parametric routes: resolve a real id from links found on the pages crawled so far.
// Two passes, because detail pages expose links to edit pages.
let pending = routes.filter((r) => r.parametric && !SKIP[r.route] && (!only || only.test(r.route)));
for (let pass = 0; pass < 2 && pending.length; pass++) {
  const next = [];
  for (const r of pending) {
    const re = toRegex(r.route);
    const url = [...links].find((h) => re.test(h.split("?")[0]) && !fixedRoutes.has(h.split("?")[0]));
    if (!url) {
      next.push(r);
      continue;
    }
    process.stdout.write(`  ${r.route} -> ${url} `);
    await capture(browser, { ...r, url });
    console.log("✓");
  }
  pending = next;
}
for (const r of pending) manifest.push({ route: r.route, area: r.area, state: "default", status: "failed", reason: "no seed id: no matching link found on crawled pages" });
for (const [route, reason] of Object.entries(SKIP)) manifest.push({ route, state: "default", status: "skipped", reason });

// Shell states on the home page.
const ctx = await context(browser, "desktop");
for (const recipe of PARAM_ONLY ? [] : shellRecipes) {
  const v = await visit(ctx, "/");
  try {
    if (await recipe.run(v.page)) await shoot(v.page, { route: "/", url: "/", area: "shell" }, recipe.name, "desktop", false);
  } catch (e) {
    manifest.push({ route: "/", area: "shell", state: recipe.name, width: "desktop", status: "failed", reason: e.message.split("\n")[0] });
  }
  await v.page.close();
}
await ctx.close();
await browser.close();

if (PARAM_ONLY) {
  // Replace the parametric entries of the previous run, keep everything else.
  const read = (n) => JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8"));
  const param = new Set(routes.filter((r) => r.parametric).map((r) => r.route));
  const keep = (list) => list.filter((m) => !param.has(m.route));
  const newShots = new Set(manifest.filter((m) => m.file).map((m) => m.file));
  for (const m of read("manifest.json")) if (param.has(m.route) && m.file && !newShots.has(m.file)) fs.rmSync(path.join(SCREENS, m.file), { force: true });
  const merged = [...keep(read("manifest.json")).filter((m) => m.status !== "skipped"), ...manifest];
  manifest.length = 0;
  manifest.push(...merged);
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(OUT, "pages.json"), JSON.stringify([...keep(read("pages.json")), ...pages], null, 2));
} else if (!only) {
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(OUT, "pages.json"), JSON.stringify(pages, null, 2));
}
const ok = manifest.filter((m) => m.status === "ok");
console.log(`\npages: ${new Set(ok.map((m) => m.route)).size}, screenshots: ${ok.length}, states: ${ok.filter((m) => m.state !== "default").length}`);
console.log("by area:", Object.entries(ok.reduce((a, m) => ((a[m.area] = (a[m.area] || 0) + 1), a), {})).map(([k, v]) => `${k}=${v}`).join(" "));
for (const m of manifest.filter((m) => m.status !== "ok")) console.log(`  ${m.status}: ${m.route} [${m.state}${m.width ? "/" + m.width : ""}] ${m.reason}`);
