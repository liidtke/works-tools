#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = path.dirname(new URL(import.meta.url).pathname);
const entries = fs.readdirSync(root, { withFileTypes: true })
  .filter((e) => !e.name.startsWith("."))
  .sort((a, b) => a.name.localeCompare(b.name));

for (const entry of entries) {
  const suffix = entry.isDirectory() ? "/" : "";
  console.log(path.join(root, entry.name) + suffix);
}
