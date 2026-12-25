// Samples computed styles of common UI elements on every crawled page and groups
// the distinct values per selector. Writes out/styles.json.
import fs from "node:fs";
import path from "node:path";
import { launch, context, settle, BASE, OUT } from "./lib/session.mjs";

const pages = JSON.parse(fs.readFileSync(path.join(OUT, "pages.json"), "utf8")).filter((p) => !p.route.startsWith("/login"));

const SELECTORS = {
  "btn (primary)": "main .btn:not([data-variant])",
  "btn outline": 'main .btn[data-variant="outline"]',
  "btn ghost": 'main .btn[data-variant="ghost"]',
  "btn destructive": 'main .btn[data-variant="destructive"]',
  "btn secondary": 'main .btn[data-variant="secondary"]',
  "btn size sm": 'main .btn[data-size="sm"]',
  card: "main .card",
  table: "main table.table",
  "table th": "main table.table th",
  "table td": "main table.table td",
  "modern-panel": "main .modern-panel",
  "modern-toolbar": "main .modern-toolbar",
  masthead: "main .modern-mast, main [class*='masthead']",
  "masthead h1/h2": "main .modern-mast h1, main .modern-mast h2",
  "page h1": "main h1",
  "page h2": "main h2",
  "page h3": "main h3",
  field: "main .field",
  label: "main label",
  input: "main input.input, main input[type=text], main input[type=email], main input[type=search]",
  select: "main select",
  badge: "main .badge",
  "record-section": "main .record-section",
  "details-grid": "main .details-grid",
  "record-steps": "main .record-steps",
  "record-empty": "main .record-empty",
  fieldset: "main fieldset",
};
const PROPS = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom", "gap", "rowGap", "borderTopWidth", "borderTopStyle", "borderTopColor", "borderRadius", "fontSize", "fontWeight", "lineHeight", "color", "backgroundColor", "height", "boxShadow", "textTransform", "letterSpacing"];

const { browser } = await launch();
const ctx = await context(browser, "desktop");
const data = {};
for (const p of pages) {
  const page = await ctx.newPage();
  await page.goto(BASE + p.url).catch(() => {});
  await settle(page);
  const sample = await page.evaluate(
    ([sels, props]) => {
      const out = {};
      for (const [name, sel] of Object.entries(sels)) {
        out[name] = [...document.querySelectorAll(sel)].slice(0, 30).map((el) => {
          const cs = getComputedStyle(el);
          const v = {};
          for (const k of props) v[k] = cs[k];
          v.box = `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`;
          return v;
        });
      }
      return out;
    },
    [SELECTORS, PROPS]
  );
  for (const [name, list] of Object.entries(sample)) {
    data[name] ||= {};
    for (const v of list)
      for (const k of [...PROPS, "box"]) {
        if (k === "box" && !name.startsWith("btn")) continue;
        const val = k === "box" ? v.box.split("x")[1] + "px tall" : v[k];
        ((data[name][k] ||= {})[val] ||= new Set()).add(p.route);
      }
  }
  await page.close();
  process.stdout.write(".");
}
await browser.close();

const json = {};
for (const [name, props] of Object.entries(data)) {
  json[name] = {};
  for (const [k, vals] of Object.entries(props)) json[name][k] = Object.fromEntries(Object.entries(vals).map(([val, set]) => [val, [...set]]).sort((a, b) => b[1].length - a[1].length));
}
fs.writeFileSync(path.join(OUT, "styles.json"), JSON.stringify(json, null, 2));
console.log("\n");
const KEY = ["paddingTop", "paddingLeft", "borderRadius", "fontSize", "fontWeight", "borderTopWidth", "box", "marginBottom", "gap"];
for (const [name, props] of Object.entries(json))
  console.log(
    name.padEnd(16),
    KEY.filter((k) => props[k] && Object.keys(props[k]).length > 1)
      .map((k) => `${k}:${Object.keys(props[k]).length}[${Object.keys(props[k]).slice(0, 4).join("|")}]`)
      .join("  ")
  );
