// Copies the screenshots referenced by docs/design-system/*.md, compressed with pngquant.
// Usage: node publish.mjs [docGlobPrefix...]   e.g. node publish.mjs 01 02 03 04
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { SCREENS } from "./lib/session.mjs";

const REPO = path.resolve(new URL("../..", import.meta.url).pathname);
const DOCS = path.join(REPO, "docs/design-system");
const DEST = path.join(DOCS, "screenshots");
fs.mkdirSync(DEST, { recursive: true });
const prefixes = process.argv.slice(2);
const docs = fs.readdirSync(DOCS).filter((f) => f.endsWith(".md") && (!prefixes.length || prefixes.some((p) => f.startsWith(p))));
const refs = new Set();
for (const d of docs) for (const m of fs.readFileSync(path.join(DOCS, d), "utf8").matchAll(/screenshots\/([\w.\-]+\.png)/g)) refs.add(m[1]);
const missing = [];
let bytes = 0;
for (const f of refs) {
  const src = path.join(SCREENS, f);
  if (!fs.existsSync(src)) {
    missing.push(f);
    continue;
  }
  const out = path.join(DEST, f);
  execFileSync("pngquant", ["--force", "--quality=60-85", "--speed", "3", "--output", out, src]);
  bytes += fs.statSync(out).size;
}
console.log(`docs: ${docs.join(", ")}\nreferenced: ${refs.size}, copied: ${refs.size - missing.length}, total ${(bytes / 1048576).toFixed(1)} MB`);
if (missing.length) console.log("MISSING:\n  " + missing.join("\n  "));
