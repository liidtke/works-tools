// Contrast ratios for token pairs, light and dark. Writes out/contrast.json.
import fs from "node:fs";
import path from "node:path";
import { OUT } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const read = (n) => fs.readFileSync(path.join(REPO, "Works/wwwroot", n), "utf8");
const block = (css, sel) => css.slice(css.indexOf(sel)).split(/\n\}/)[0];
const parse = (text) => Object.fromEntries([...text.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((m) => [m[1], m[2].trim()]));
const light = parse(block(read("styles.css"), ":root"));
const dark = { ...light, ...parse(block(read("theme.css"), "html.dark")) };

const resolve = (vars, v, d = 0) => {
  const m = /^var\((--[a-z0-9-]+)\)$/i.exec(v || "");
  return m && d < 8 ? resolve(vars, vars[m[1]], d + 1) : v;
};
const rgb = (hex) => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
};

// [foreground, background, role, minimum]
const pairs = [
  ["--c-foreground", "--c-surface", "body text on page", 4.5],
  ["--c-foreground", "--c-above", "text on card/panel", 4.5],
  ["--c-muted", "--c-surface", "muted text on page", 4.5],
  ["--c-muted", "--c-above", "muted text on card", 4.5],
  ["--c-muted", "--tbl-header-bg", "table header text", 4.5],
  ["--primary-foreground", "--primary", "primary button label", 4.5],
  ["--ink", "--c-surface", "brand/link text on page", 4.5],
  ["--ink", "--c-above", "brand/link text on card", 4.5],
  ["--c-error", "--c-above", "error text on card", 4.5],
  ["--c-success", "--c-above", "success text on card", 4.5],
  ["--c-warning", "--c-above", "warning text on card", 4.5],
  ["--c-info", "--c-above", "info text on card", 4.5],
  ["--c-focus", "--c-surface", "focus ring vs page (non-text)", 3],
  ["--c-shadow", "--c-surface", "border vs page (non-text)", 3],
  ["--c-shadow", "--c-above", "border vs card (non-text)", 3],
  ["--c-control-border", "--c-input-bg", "control border vs input bg (non-text)", 3],
  ["--c-control-border", "--c-above", "control border vs card (non-text)", 3],
  ["--c-debit", "--c-above", "debit amount on card", 4.5],
  ["--c-credit", "--c-above", "credit amount on card", 4.5],
  ["--btn-disabled-text", "--btn-bg-default", "disabled button text (exempt)", 0],
  ["--job-pay", "--c-surface", "area accent: pay", 3],
  ["--job-orders", "--c-surface", "area accent: orders", 3],
  ["--job-stock", "--c-surface", "area accent: stock", 3],
  ["--job-requests", "--c-surface", "area accent: requests", 3],
  ["--job-people", "--c-surface", "area accent: people", 3],
  ["--job-books", "--c-surface", "area accent: books", 3],
];

const result = pairs.map(([fg, bg, role, min]) => {
  const row = { fg, bg, role, min };
  for (const [name, vars] of [["light", light], ["dark", dark]]) {
    const a = resolve(vars, vars[fg]);
    const b = resolve(vars, vars[bg]);
    row[name] = /^#/.test(a) && /^#/.test(b) ? { fg: a, bg: b, ratio: ratio(a, b), pass: min === 0 || ratio(a, b) >= min } : { fg: a, bg: b, ratio: null };
  }
  return row;
});
fs.writeFileSync(path.join(OUT, "contrast.json"), JSON.stringify({ light, dark: parse(block(read("theme.css"), "html.dark")), pairs: result }, null, 2));
for (const r of result) console.log(r.role.padEnd(38), "L", String(r.light.ratio).padEnd(5), r.light.pass ? "ok  " : "FAIL", "D", String(r.dark.ratio).padEnd(5), r.dark.pass ? "ok" : "FAIL");
