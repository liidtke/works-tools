import fs from "node:fs";
import path from "node:path";
import { OUT } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const c = JSON.parse(fs.readFileSync(path.join(OUT, "contrast.json"), "utf8"));
const t = JSON.parse(fs.readFileSync(path.join(OUT, "tally.json"), "utf8"));
const mark = (r) => (r.ratio == null ? "n/a" : `${r.ratio}:1 ${r.pass ? "✅" : "❌"}`);
const contrast =
  "| Pair | Foreground / background | Needs | Light | Dark |\n| --- | --- | --- | --- | --- |\n" +
  c.pairs.map((p) => `| ${p.role} | \`${p.fg}\` on \`${p.bg}\` | ${p.min ? p.min + ":1" : "exempt"} | ${mark(p.light)} | ${mark(p.dark)} |`).join("\n");
const sp = t.utilities.spacing;
const spacing =
  "   | Utility | Values used (count) |\n   | --- | --- |\n" +
  Object.entries(sp)
    .map(([k, v]) => `   | \`${k}-*\` | ${Object.entries(v).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} (${n})`).join(", ")} |`)
    .join("\n");
const tokens = fs.readFileSync(path.join(OUT, "tokens.md"), "utf8").replace(/^### /gm, "#### ");
const tpl = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "foundations.tpl.md"), "utf8");
const out = tpl.replace("{{CONTRAST}}", contrast).replace("{{TOKENS}}", tokens.trim()).replace("{{SPACING}}", spacing);
fs.writeFileSync(path.join(REPO, "docs/design-system/01-foundations.md"), out);
console.log("written", out.split("\n").length, "lines");
