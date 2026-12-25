// phone screenshots in vertical segments: node rw-ph.mjs <name> <url> [theme] [segHeight]
import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, theme = "light", seg = "1000"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page);
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 100)); } window.scrollTo(0, 0); });
await page.waitForTimeout(2800);
const h = await page.evaluate(() => document.documentElement.scrollHeight);
const sw = await page.evaluate(() => document.documentElement.scrollWidth);
const n = Math.ceil(h / +seg);
for (let i = 0; i < n; i++) await page.screenshot({ path: `out/rw/${name}-${i}.png`, fullPage: true, clip: { x: 0, y: i * +seg, width: 390, height: Math.min(+seg, h - i * +seg) } });
console.log(`h=${h} scrollW=${sw} segs=${n} errs=${page.errs}`);
await browser.close();
