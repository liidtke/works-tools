// Checks relative links and #anchors in docs/design-system/*.md (GitHub slug rules).
import fs from "node:fs";
import path from "node:path";

const DOCS = path.resolve(new URL("../../docs/design-system", import.meta.url).pathname);
const slug = (h) => h.trim().toLowerCase().replace(/<[^>]+>/g, "").replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
const anchors = {};
for (const f of fs.readdirSync(DOCS).filter((f) => f.endsWith(".md"))) {
  const text = fs.readFileSync(path.join(DOCS, f), "utf8").replace(/```[\s\S]*?```/g, "");
  anchors[f] = new Set([...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => slug(m[1])));
}
let bad = 0;
for (const f of Object.keys(anchors)) {
  const text = fs.readFileSync(path.join(DOCS, f), "utf8").replace(/```[\s\S]*?```/g, "");
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const link = m[1];
    if (/^https?:/.test(link)) continue;
    const [file, anchor] = link.split("#");
    const target = file || f;
    if (file && !fs.existsSync(path.join(DOCS, file))) {
      console.log(`${f}: missing file ${link}`);
      bad++;
      continue;
    }
    if (anchor && target.endsWith(".md") && !anchors[target]?.has(anchor)) {
      console.log(`${f}: missing anchor ${link}`);
      bad++;
    }
  }
}
console.log(bad ? `${bad} broken links` : "all links ok");
