import { open, settle, BASE } from "./rw-lib.mjs";
const [url, sel, w = "desktop"] = process.argv.slice(2);
const { browser, page } = await open({ w });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(800);
console.log(await page.evaluate((sel) => [...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.tagName}.${e.className.toString().slice(0,40)}#${e.id} y=${Math.round(r.top+scrollY)} h=${Math.round(r.height)} x=${Math.round(r.left)} w=${Math.round(r.width)} mt=${c.marginTop} pt=${c.paddingTop} bg=${c.backgroundColor}`; }).join("\n"), sel));
await browser.close();
