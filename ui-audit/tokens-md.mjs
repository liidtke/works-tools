// Emits markdown token tables (light/dark/role/status) to out/tokens.md.
import fs from "node:fs";
import path from "node:path";
import { OUT } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const read = (n) => fs.readFileSync(path.join(REPO, "Works/wwwroot", n), "utf8");
const block = (css, sel) => css.slice(css.indexOf(sel)).split(/\n\}/)[0];
const parse = (text) => {
  const out = new Map();
  for (const m of text.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out.set(m[1], m[2].trim().replace(/\s+/g, " "));
  return out;
};
const light = parse(block(read("styles.css"), ":root"));
const darkText = block(read("theme.css"), "html.dark");
const dark = parse(darkText);
const darkDupes = [...darkText.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]).filter((t, i, a) => a.indexOf(t) !== i);
const sidebar = parse(block(read("theme.css"), "html[data-theme]"));

// Usage count of var(--token) across CSS + F#.
const cssAll = ["styles.css", "modern.css", "sidebar.css", "theme.css", "installments.css", "attachments.css", "login.css"].map(read).join("\n");
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (["bin", "obj"].includes(e.name) ? [] : walk(path.join(d, e.name))) : e.name.endsWith(".fs") ? [path.join(d, e.name)] : []));
const fsAll = ["Works.UI", "Works.UI.Components", "Works.Accounting/UI"].flatMap((d) => walk(path.join(REPO, d))).filter((f) => !f.endsWith("DesignSystem.fs")).map((f) => fs.readFileSync(f, "utf8")).join("\n");
const uses = (t) => (cssAll.match(new RegExp(`var\\(${t}[,)]`, "g")) || []).length + (fsAll.match(new RegExp(`var\\(${t}[,)]`, "g")) || []).length;

const groups = [
  ["Palette (source of truth)", /^--c-/],
  ["Brand", /^--(ink|primary|ring)/],
  ["Area accents", /^--job-/],
  ["Basecoat / shadcn aliases", /^--(background|foreground|card|popover|muted|accent|destructive|border$|input$|secondary)/],
  ["Shape, shadow, motion", /^--(border-radius|transition|shadow-)/],
  ["Typography", /^--(font-|size-|default-font)/],
  ["Layout & breakpoints", /^--(sm|md|lg|grid-unit|gap-|default-height)$|^--gap-/],
  ["Legacy component tokens", /^--(basic-|negative|text-|bevel-|default-bg|panel-bg|toolbar-bg|hover-bg|active-bg|btn-|tbl-|menu-|divider-|section-|home-menu-)/],
];
const legacy = /^--(basic-|negative|text-light|text-dark|bevel-|default-bg|panel-bg|toolbar-bg|btn-|tbl-|menu-|section-|home-menu-|size-|grid-unit|gap-)/;

const external = /^--(background|foreground|card|card-foreground|popover|popover-foreground|primary|primary-foreground|secondary|secondary-foreground|muted|muted-foreground|accent|accent-foreground|destructive|border|input|ring|default-font-family)$/;
const all = [...new Set([...light.keys(), ...dark.keys()])];
const seen = new Set();
let md = "";
for (const [title, re] of groups) {
  const list = all.filter((t) => re.test(t) && !seen.has(t));
  list.forEach((t) => seen.add(t));
  md += `\n### ${title}\n\n| Token | Light (\`:root\`) | Dark (\`html.dark\`) | Uses | Status |\n| --- | --- | --- | --- | --- |\n`;
  for (const t of list) {
    const n = uses(t);
    const status = external.test(t) ? "read by basecoat/Tailwind" : legacy.test(t) ? (n === 0 ? "deprecated, unused" : "deprecated") : n === 0 ? "unused" : "";
    md += `| \`${t}\` | \`${light.get(t) ?? "—"}\` | \`${dark.get(t) ?? "(inherits)"}\` | ${n} | ${status} |\n`;
  }
}
const rest = all.filter((t) => !seen.has(t));
if (rest.length) md += `\nUngrouped: ${rest.join(", ")}\n`;
md += `\n### Sidebar (\`html[data-theme]\` in theme.css)\n\n| Token | Value |\n| --- | --- |\n` + [...sidebar].map(([k, v]) => `| \`${k}\` | \`${v}\` |`).join("\n") + "\n";
fs.writeFileSync(path.join(OUT, "tokens.md"), md);
console.log("tokens:", all.length, "dark duplicates:", [...new Set(darkDupes)].join(" "), "ungrouped:", rest.join(" "));
console.log("unused:", all.filter((t) => uses(t) === 0).join(" "));
