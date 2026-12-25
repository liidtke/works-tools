// node rw-dir-batch.mjs "prefix" w theme url1 url2 ...
import { open, settle, BASE } from "./rw-lib.mjs";
const [prefix, w, theme, ...urls] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
for (const u of urls) {
  const name = prefix + u.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  try {
    await page.goto(BASE + u); await settle(page);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0,0); });
    await page.waitForTimeout(500);
    await page.addStyleTag({ content: ".site-masthead,.section-nav{position:static!important}" });
    await page.screenshot({ path: `out/rw/${name}.png`, fullPage: true });
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    console.log(name, "overflow", ov, page.url().replace(BASE,""));
  } catch (e) { console.log(name, "ERR", e.message.slice(0,100)); }
}
console.log(page.errs); await browser.close();
