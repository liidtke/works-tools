// Page × pattern matrix -> out/inventory.md. One row per page route (by source file).
import fs from "node:fs";
import path from "node:path";
import { OUT } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const routes = JSON.parse(fs.readFileSync(path.join(OUT, "routes.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, "manifest.json"), "utf8"));
const SKIP = new Set(["/test", "/organizations/partials/select", "/dev/combobox/partials/fruits", "/accounts-payable/payments/configuration/partials/approvals", "/accounts-payable/source", "/accounts-payable/payments/{%s}/bank-files/{%i}", "/not-found"]);

// shared: ✓, custom: ✎ (hand-built equivalent), blank: not present
const checks = [
  ["Wrapper", /PageChrome\.modern|\|> modern\b/, /section_container/],
  ["Header", /masthead/, /h[1-4]\s*\(\s*class'\s*=\s*"heading|class' = "flex[^"]*"\s*\)\s*\{\s*h[12]/],
  ["Search", /searchInput/, /type'\s*=\s*"search"/],
  ["Table", /LoadMore\.withTable|ListCards\.withTable/, /table\s*\(\s*class'\s*=\s*"[^"]*table/],
  ["Cards", /ListCards\.card/, /class'\s*=\s*"card[ "]/],
  ["Dialog", /ActionModal\.(modal|dialog|dialogWithActions|dialogView)/, /dialog\s*\(\s*id\s*=|let private dialog \(|\.dialog\s+\(/],
  ["Select", /Combobox\./, /select\s*\(.*class'\s*=\s*"select/],
  ["Section card", null, /record-section/],
  ["Details", null, /details-grid|record-fields/],
  ["Timeline", null, /record-steps/],
  ["Wizard", null, /ap-wizard/],
  ["Area nav", /Nav\.inner|segmentNav/, /role", "tab"|\[role=tab\]|class' = "tabs"/],
  ["Feedback", /Toasts\.|Alerts\./, null],
];

const files = new Map();
for (const r of routes) {
  if (SKIP.has(r.route)) continue;
  (files.get(r.file) || files.set(r.file, []).get(r.file)).push(r.route);
}
// Accounting setup tabs are partial-only modules; list them under their host page.
for (const f of fs.readdirSync(path.join(REPO, "Works.Accounting/UI"))) {
  const rel = `Works.Accounting/UI/${f}`;
  if (!f.endsWith(".fs") || files.has(rel) || ["Common.fs", "Selectors.fs", "Query.fs"].includes(f)) continue;
  const text = fs.readFileSync(path.join(REPO, rel), "utf8");
  if (/class'\s*=/.test(text)) files.set(rel, ["(partial, rendered inside /accounting or /accounting/setup)"]);
}
const areaOf = (file) => (file.startsWith("Works.Accounting") ? "accounting" : routes.find((r) => r.file === file).area);
const cell = (text, [, shared, custom]) => {
  const s = shared && shared.test(text);
  const c = custom && custom.test(text);
  return s && c ? "✓ ✎" : s ? "✓" : c ? "✎" : "";
};
const shots = (route) => {
  const m = manifest.find((x) => x.route === route && x.state === "default" && x.width === "desktop" && x.status === "ok");
  return m ? `[img](screenshots/${m.file})` : "—";
};

let md = `| Area | Page route(s) | Source | ${checks.map((c) => c[0]).join(" | ")} | Screenshot |\n| ${["---", "---", "---", ...checks.map(() => ":-:"), "---"].join(" | ")} |\n`;
const rows = [...files.entries()].sort((a, b) => (areaOf(a[0]) + a[0]).localeCompare(areaOf(b[0]) + b[0]));
const totals = Object.fromEntries(checks.map((c) => [c[0], { s: 0, c: 0 }]));
for (const [file, rs] of rows) {
  const text = fs.readFileSync(path.join(REPO, file), "utf8");
  const area = areaOf(file);
  const cells = checks.map((c) => cell(text, c));
  cells.forEach((v, i) => {
    if (v.includes("✓")) totals[checks[i][0]].s++;
    if (v.includes("✎")) totals[checks[i][0]].c++;
  });
  md += `| ${area} | ${rs.map((r) => `\`${r}\``).join("<br>")} | \`${file.replace(/^Works\.(UI|Accounting\/UI)\//, (m) => (m.includes("Accounting") ? "Acc/" : ""))}\` | ${cells.join(" | ")} | ${shots(rs[0])} |\n`;
}
md += `\n**Totals (${rows.length} page files):** ` + checks.map((c) => `${c[0]} ✓${totals[c[0]].s} ✎${totals[c[0]].c}`).join(" · ") + "\n";
fs.writeFileSync(path.join(OUT, "inventory.md"), md);
console.log(md.split("\n").slice(-2).join("\n"));
