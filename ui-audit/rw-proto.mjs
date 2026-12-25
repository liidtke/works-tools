import { chromium } from "playwright";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
for (const n of ["index", "details", "create", "wizard"]) {
  await p.goto(`file:///home/aldo/Projects/works/docs/ui-prototype/service-requests/mobile/${n}.html`);
  await p.waitForTimeout(500);
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let i = 0, y = 0; y < h; i++, y += 1000) await p.screenshot({ path: `out/rw/mproto-${n}-${i}.png`, fullPage: true, clip: { x: 0, y, width: 390, height: Math.min(1000, h - y) } });
  console.log(n, h);
}
await b.close();
