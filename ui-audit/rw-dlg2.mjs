import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, sel, theme = "light", w = "desktop"] = process.argv.slice(2);
const { browser, page } = await open({ theme, w });
await page.goto(BASE + url); await settle(page);
await page.locator(sel).first().click(); await page.waitForTimeout(900);
await page.screenshot({ path: `out/rw/${name}.png` });
console.log(await page.evaluate(() => { const d = document.querySelector("dialog[open] > div"); const r = d.getBoundingClientRect(); const c = getComputedStyle(d); return `h=${r.height} top=${r.top} max=${c.maxHeight} overflow=${c.overflowY} display=${c.display} dialogH=${document.querySelector("dialog[open]").getBoundingClientRect().height}`; }));
await browser.close();
