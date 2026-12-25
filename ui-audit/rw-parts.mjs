// usage: node rw-parts.mjs <name> <url> [width] [theme]  -> out/rw/<name>-<i>.png for each .page-content child
import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, w = "desktop", theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page);
// trigger lazy slots
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } window.scrollTo(0,0); });
await page.waitForTimeout(3500); await settle(page);
await page.evaluate(() => { const n = document.querySelector(".section-nav"); if (n) n.style.position = "static"; });
const kids = await page.$$(".page-content > *");
let i = 0;
for (const k of kids) {
  const box = await k.boundingBox();
  if (!box || box.height < 8) continue;
  const cls = await k.evaluate(e => e.className || e.id || e.tagName);
  await k.screenshot({ path: `out/rw/${name}-${String(i).padStart(2,"0")}.png` });
  console.log(i++, cls.toString().slice(0,50), Math.round(box.height));
}
console.log("errors", page.errs);
await browser.close();
